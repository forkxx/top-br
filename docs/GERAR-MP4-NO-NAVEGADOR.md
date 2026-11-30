# Gerar MP4 (e GIF/WebM) no navegador

Como o Estúdio do Top BR gera o vídeo da **animação do top 15** direto no navegador, sem servidor e sem arquivo
pré-gerado, e como reaproveitar a mesma receita em outro projeto.

Tudo aqui foi tirado do código real:

| Arquivo | O que faz |
| --- | --- |
| `src/components/GeradorGif.tsx` | Desenho dos quadros no canvas, prévia, exportação de GIF, MP4 e WebM, botões e mensagens |
| `src/lib/h264.ts` | Ajudantes de H.264: Annex B → formato MP4, montagem do `avcC`, texto do codec a partir do SPS |
| `public/vendor/h264-mp4-encoder.web.js` | Codificador H.264 em WebAssembly (reserva para o Firefox), ~1,7 MB |
| `public/vendor/h264-mp4-encoder.LICENSE.md` | Licença MIT do codificador acima |
| `eslint.config.mjs` | Exclui `public/vendor/**` do lint |
| `next.config.ts` e `.github/workflows/pages.yml` | Export estático para o GitHub Pages |

---

## 1. Visão geral

A ideia central é **uma única função de desenho** que, dado um instante `t` em segundos, pinta o quadro inteiro
num `<canvas>`:

```ts
desenhar(ctx, dados, formato, t, fontes, imagens)
```

Como o desenho é determinístico (só depende de `t`), a mesma função serve para:

- a **prévia** em loop na tela (meia resolução, `requestAnimationFrame`);
- o **MP4** (quadro a quadro, 30 fps, sem esperar o tempo real);
- o **GIF** (quadros só onde há movimento, 15 fps, meia resolução);
- o **WebM** (gravação em tempo real do canvas).

O MP4 é o formato principal porque é o que abre no WhatsApp, no iPhone, no Instagram e no X. Para chegar a ele em
qualquer navegador, o Estúdio tenta vários caminhos em ordem e cai para o próximo quando um falha.

### Fluxo do botão "Baixar MP4"

```
 Clique em "Baixar MP4"
          │
          ▼
 ┌──────────────────────────────────────────────┐
 │ 1) WebCodecs (VideoEncoder H.264) + mp4-muxer│  rápido: poucos segundos
 │    para cada perfil aceito pelo navegador:   │
 │      avc1.640028 (High) → 4D0028 (Main) →    │
 │      42E028 / 42002A (Baseline)              │
 │    e em cada perfil, dois modos:             │
 │      "avc"    → usa o avcC do navegador      │
 │      "annexb" → monta o avcC a partir do     │
 │                 SPS/PPS dos quadros          │
 └──────────────┬───────────────────────────────┘
       falhou   │  (marca mp4Falhou: nas próximas vezes pula esta etapa)
                ▼
 ┌──────────────────────────────────────────────┐
 │ 2) Codificador H.264 em WebAssembly          │  10 a 30 s; baixa 1,7 MB
 │    (h264-mp4-encoder, só carregado agora)    │  só quando precisa
 └──────────────┬───────────────────────────────┘
       falhou   │
                ▼
 ┌──────────────────────────────────────────────┐
 │ 3) MediaRecorder em video/mp4 (tempo real)   │  dura o mesmo que o vídeo
 └──────────────┬───────────────────────────────┘
       falhou   │
                ▼
 ┌──────────────────────────────────────────────┐
 │ 4) MediaRecorder em WebM, automático,        │  avisa em português que o
 │    + aviso "não deu MP4" e motivo provável   │  WebM não abre no WhatsApp/iPhone
 └──────────────┬───────────────────────────────┘
       falhou   │
                ▼
   Mensagem sugerindo o GIF ou outro navegador
   + "Detalhe técnico" com o erro de cada tentativa

 Deu certo em qualquer etapa → baixa o arquivo, mostra tamanho e medida,
 e (no celular) aparece o botão "Compartilhar MP4" (Web Share API).
```

---

## 2. Requisitos e compatibilidade

### APIs usadas

| API | Para quê | Observação |
| --- | --- | --- |
| Canvas 2D | Desenhar cada quadro | Imagens de outro domínio "contaminam" o canvas e bloqueiam a exportação (ver armadilhas) |
| `VideoEncoder` / `VideoFrame` (WebCodecs) | Codificar H.264 quadro a quadro | **Só existe em contexto seguro** (HTTPS ou `localhost`). Em `file://` ou `about:blank` é `undefined` |
| `WebAssembly` | Codificador H.264 de reserva | Presente em todos os navegadores atuais |
| `MediaRecorder` + `canvas.captureStream()` | WebM e MP4 em tempo real | Tipos testados com `MediaRecorder.isTypeSupported` |
| `navigator.share` / `navigator.canShare` | Botão "Compartilhar" | Só aparece se `canShare({ files })` disser que sim (na prática, celular) |
| `document.fonts.load` | Esperar a fonte do título antes de desenhar | Falha não impede a animação |

### Por navegador (comportamento esperado pelo código)

| Navegador | Caminho do MP4 | Comentário |
| --- | --- | --- |
| Chrome / Edge (computador e Android) | 1) WebCodecs, perfil High (`avc1.640028`) | Caso normal. O `avcC` vem pronto em `decoderConfig.description`. Poucos segundos |
| Safari (Mac e iPhone/iPad, versões com WebCodecs) | 1) WebCodecs | Mesmo caminho do Chrome. Em versões antigas sem `VideoEncoder`, vai para o WASM |
| Firefox | 1) é tentado e costuma falhar → 2) WASM | O `VideoEncoder` do Firefox diz aceitar H.264, mas entrega `decoderConfig` nulo e, em alguns casos, quadros sem SPS/PPS. Daí o WASM (Baseline) |
| Navegador sem WebCodecs nem WASM, com MediaRecorder MP4 | 3) Gravador em tempo real | Raro hoje |
| Nada disso | 4) WebM ou só GIF | Mensagem em português simples |

> Não há teste automatizado em cada navegador real. A tabela descreve o que o código faz em cada caso e o que foi
> observado no Chromium e relatado no Firefox durante o desenvolvimento.

### O que sai de fato (conferido com `ffprobe`)

| Origem | Perfil | Pixels | `moov` (índice) | Exemplo |
| --- | --- | --- | --- | --- |
| WebCodecs no Chromium | High, nível 3.2 (feed) / 4.0 (stories) | `yuvj420p` | **no início** (faststart) | feed de ~10 s ≈ 0,7 MB; stories ≈ 1,1 MB |
| WASM (h264-mp4-encoder) | **Baseline**, nível 3.2 | `yuv420p` | **no fim** (sem faststart) | — |

Os dois abrem no WhatsApp e no iPhone: o que importa para esses apps é **H.264 com 4:2:0 de 8 bits** num MP4. O
Baseline é o mais seguro de todos, por isso fica como última tentativa do WebCodecs e é o único do WASM.

---

## 3. Dependências e licenças

| Pacote | Versão no projeto | Licença | Uso |
| --- | --- | --- | --- |
| [`mp4-muxer`](https://www.npmjs.com/package/mp4-muxer) | 5.2.2 | MIT | Junta os quadros do `VideoEncoder` num arquivo MP4 (`Muxer`, `ArrayBufferTarget`) |
| [`gifenc`](https://www.npmjs.com/package/gifenc) | 1.0.3 | MIT | GIF: `GIFEncoder`, `quantize`, `applyPalette` |
| `h264-mp4-encoder` (Trevor Sundberg, 2020) | arquivo `web.js` copiado em `public/vendor/` | MIT (cópia da licença ao lado) | Codificador H.264 + MP4 em WebAssembly, expõe `window.HME` |

Observação: o npm marca o `mp4-muxer` como **descontinuado em favor do Mediabunny** (do mesmo autor). Ele ainda
funciona, mas num projeto novo vale avaliar o Mediabunny.

Instalação num projeto novo:

```bash
npm install mp4-muxer gifenc
# o codificador WASM é um arquivo estático: copie h264-mp4-encoder.web.js e a licença para public/vendor/
```

---

## 4. Passo a passo para reproduzir em outro projeto

### 4.1. Escreva a função de desenho

Uma função pura `desenhar(ctx, t)` que limpa o canvas e pinta o quadro do instante `t`. No Top BR:

- os tempos são constantes (`INTRO = 1.2`, `TRANSICAO = 0.9`, `PAUSA = 0.3`, `FINAL = 3`, e no stories
  `CAPA = 1.2`, `FUSAO_LOOP = 0.4`);
- `duracao()` soma esses tempos;
- `progresso()` converte `t` num índice fracionário de quadro-chave, com a curva `suave` (ease-in-out cúbica).

Carregue **antes** de desenhar tudo o que for assíncrono: fontes (`document.fonts.load`) e imagens (`new Image()`
com `onload`). Uma imagem que falha vira `null` e o desenho usa um substituto ("?").

### 4.2. Descubra os perfis H.264 aceitos

```ts
const PERFIS_H264 = ["avc1.640028", "avc1.4D0028", "avc1.42E028", "avc1.42002A"]; // High, Main, Baseline, Baseline

function configH264(codec: string, w: number, h: number): VideoEncoderConfig {
  return { codec, width: w, height: h, bitrate: 8_000_000, framerate: 30, avc: { format: "avc" } };
}

async function codecsH264(w: number, h: number): Promise<string[]> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return [];
  const aceitos: string[] = [];
  for (const codec of PERFIS_H264) {
    try {
      const r = await VideoEncoder.isConfigSupported(configH264(codec, w, h));
      if (r.supported) aceitos.push(codec);
    } catch { /* perfil recusado */ }
  }
  return aceitos;
}
```

O nível no fim do codec (`28` = 4.0, `2A` = 4.2) precisa cobrir o tamanho: 1080×1920 a 30 fps cabe no 4.0. A checagem
é feita de novo sempre que o formato muda (feed ou stories), porque o suporte depende do tamanho.

### 4.3. Codifique com WebCodecs e monte o MP4

O essencial, simplificado a partir de `gerarMp4WebCodecs`:

```ts
import { ArrayBufferTarget, Muxer } from "mp4-muxer";

const muxer = new Muxer({
  target: new ArrayBufferTarget(),
  video: { codec: "avc", width: W, height: H, frameRate: 30 },
  fastStart: "in-memory", // índice (moov) no início: o vídeo começa a tocar antes de baixar inteiro
});

let erro: Error | null = null;
const codificador = new VideoEncoder({
  output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), // caminho normal (Chrome, Edge, Safari)
  error: (e) => (erro = e),
});
codificador.configure({ ...configH264(codec, W, H), avc: { format: "avc" } });

const n = Math.ceil(duracaoTotal * 30);
const dur = 1_000_000 / 30; // microssegundos
for (let i = 0; i <= n; i++) {
  if (erro) throw erro;
  desenhar(ctx, Math.min(i / 30, duracaoTotal));
  const quadro = new VideoFrame(canvas, { timestamp: Math.round(i * dur), duration: Math.round(dur) });
  codificador.encode(quadro, { keyFrame: i % 60 === 0 }); // quadro-chave a cada 2 s
  quadro.close(); // obrigatório: senão a memória de vídeo acaba
  // não deixa a fila crescer e devolve a vez para a tela atualizar o "Gerando MP4… N%"
  while (codificador.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5));
  if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0));
}
await codificador.flush();
codificador.close();
muxer.finalize();
const blob = new Blob([muxer.target.buffer], { type: "video/mp4" });
```

Pontos que importam:

- **Não é tempo real.** O laço desenha e codifica o mais rápido que o aparelho consegue; um vídeo de 10 s sai em
  poucos segundos.
- **`timestamp` e `duration` em microssegundos**, calculados pelo índice do quadro (nunca pelo relógio).
- **`quadro.close()`** depois de cada `encode`.
- **Controle da fila** (`encodeQueueSize > 8`) para não estourar memória em aparelho fraco.
- O canvas de exportação é criado à parte, em resolução cheia (1080×1080 ou 1080×1920), sem mexer na prévia.

### 4.4. Quando o navegador não entrega o `avcC` (Firefox)

O `mp4-muxer` precisa do **avcC** (`AVCDecoderConfigurationRecord`, com SPS e PPS) para escrever o cabeçalho do
vídeo. Chrome, Edge e Safari mandam isso em `meta.decoderConfig.description` no primeiro quadro. O Firefox pode
mandar `decoderConfig` nulo, e aí o `muxer.finalize()` quebra.

A solução do Top BR (`src/lib/h264.ts`):

1. Tenta de novo com `avc: { format: "annexb" }`. Nesse formato, os parâmetros SPS (NAL tipo 7) e PPS (tipo 8) vêm
   dentro dos quadros-chave, separados por códigos de início `00 00 01` / `00 00 00 01`.
2. `normalizarQuadro(bytes)` aceita o quadro em Annex B **ou** já em formato MP4 (4 bytes de tamanho + NAL), separa
   SPS/PPS, descarta o delimitador de quadro (tipo 9) e devolve o quadro com prefixos de tamanho de 4 bytes.
3. `montarAvcC(sps, pps)` monta o registro: `[1, perfil, compatibilidade, nível, 0xFF, 0xE0 | nº de SPS, …SPS…,
   nº de PPS, …PPS…]` (cada um com 2 bytes de tamanho na frente).
4. `codecDoSps(sps)` gera o texto do codec, por exemplo `avc1.64002A`, a partir dos bytes 1 a 3 do SPS.
5. No primeiro quadro, passa essa configuração montada para o muxer com `addVideoChunkRaw`:

```ts
const bruto = new Uint8Array(chunk.byteLength);
chunk.copyTo(bruto);
const { quadro, sps, pps } = normalizarQuadro(bruto);
let meta: EncodedVideoChunkMetadata | undefined;
if (!configurado) {
  if (!sps.length || !pps.length) throw new SemConfigH264("sem SPS/PPS no quadro");
  meta = {
    decoderConfig: { codec: codecDoSps(sps[0]), codedWidth: W, codedHeight: H, description: montarAvcC(sps, pps) },
  };
  configurado = true;
}
muxer.addVideoChunkRaw(quadro, chunk.type, chunk.timestamp, chunk.duration ?? 0, meta);
```

Mesmo com isso, há casos no Firefox em que nem SPS/PPS aparecem. Por isso existe a reserva em WebAssembly.

O laço tenta **cada perfil aceito × os dois modos** (`avc` e `annexb`) e para no primeiro que dá certo. Se nenhum der,
guarda `mp4Falhou = true` para não repetir as tentativas inúteis nos próximos cliques.

Para o diagnóstico, o primeiro quadro gera uma "pista": tipo do quadro, tamanho, primeiros 12 bytes em hexadecimal e
se `decoderConfig`/`description` vieram. Ela entra na mensagem do erro `SemConfigH264`.

### 4.5. Reserva: codificador H.264 em WebAssembly

O arquivo `h264-mp4-encoder.web.js` define `window.HME`. Ele é carregado **só quando precisa**, por uma tag
`<script>` criada na hora, com cache da promessa (e limpeza do cache se falhar, para deixar tentar de novo):

```ts
let carregandoHme: Promise<ModuloHme> | null = null;
function carregarHme(): Promise<ModuloHme> {
  const w = window as unknown as { HME?: ModuloHme };
  if (w.HME) return Promise.resolve(w.HME);
  if (!carregandoHme) {
    carregandoHme = new Promise<ModuloHme>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `${BASE}/vendor/h264-mp4-encoder.web.js`; // BASE = basePath do GitHub Pages
      s.async = true;
      s.onload = () => (w.HME ? resolve(w.HME) : reject(new Error("h264-mp4-encoder carregou sem HME")));
      s.onerror = () => reject(new Error(`não foi possível baixar ${s.src}`));
      document.head.appendChild(s);
    }).catch((e) => { carregandoHme = null; throw e; });
  }
  return carregandoHme;
}
```

Uso:

```ts
const cod = await hme.createH264MP4Encoder();
try {
  cod.width = W; cod.height = H;          // precisam ser pares
  cod.frameRate = 30;
  cod.kbps = 8000;
  cod.speed = 10;                          // 0 = melhor qualidade, 10 = mais rápido
  cod.groupOfPictures = 60;                // quadro-chave a cada 2 s
  cod.initialize();
  for (let i = 0; i <= n; i++) {
    desenhar(ctx, Math.min(i / 30, duracaoTotal));
    cod.addFrameRgba(ctx.getImageData(0, 0, W, H).data);
    if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); // deixa a tela atualizar
  }
  cod.finalize();
  const bytes = cod.FS.readFile(cod.outputFilename); // arquivo no sistema de arquivos virtual do WASM
  cod.FS.unlink(cod.outputFilename);
  return new Blob([bytes.slice().buffer], { type: "video/mp4" });
} finally {
  cod.delete(); // libera a memória do WASM
}
```

O canvas desse caminho é criado com `getContext("2d", { willReadFrequently: true })`, porque cada quadro passa por
`getImageData`. Num teste no Chromium deste ambiente, 60 quadros 1080×1080 levaram ~2 s; o vídeo inteiro leva de
10 a 30 s, conforme o aparelho.

### 4.6. Reserva em tempo real: MediaRecorder

Usado para o WebM (botão próprio e reserva automática) e para MP4 só se as duas opções acima falharem:

```ts
const MIMES_WEBM = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
const MIMES_MP4 = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4"];
const tipo = (lista: string[]) => lista.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;

const stream = canvas.captureStream(30);
const gravador = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
const partes: Blob[] = [];
gravador.ondataavailable = (e) => e.data.size && partes.push(e.data);
const terminou = new Promise<void>((r) => (gravador.onstop = () => r()));
gravador.start();
// desenha com requestAnimationFrame usando o relógio real, até duracaoTotal + 0,3 s
gravador.stop();
await terminou;
stream.getTracks().forEach((t) => t.stop());
const blob = new Blob(partes, { type: mime.split(";")[0] });
```

Desvantagens: leva o mesmo tempo do vídeo, a aba precisa ficar visível (o navegador desacelera o
`requestAnimationFrame` em aba escondida) e o WebM não abre no WhatsApp nem no iPhone.

### 4.7. GIF

`gifenc` com estas escolhas:

- **meia resolução** (540×540 ou 540×960) para ficar leve;
- **uma paleta única de 256 cores**, tirada de 4 amostras (começo, meio, lista final e último quadro) juntas em
  `quantize`;
- **quadros só onde há movimento**: trechos parados viram um único quadro com `delay` longo; transições saem a 15 fps;
- `repeat: 0` (loop infinito) e a paleta só no primeiro quadro.

### 4.8. Entrega: download e Compartilhar

```ts
function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const arq = new File([blob], nome, { type: blob.type });
const pode = typeof navigator.canShare === "function" && navigator.canShare({ files: [arq] });
// se `pode`, mostra o botão; o clique chama:
await navigator.share({ files: [arq], title: "Top BR" }); // cancelar cai no catch e é ignorado
```

`navigator.share` precisa ser chamado **a partir de um clique** (gesto da pessoa). Por isso o arquivo é baixado
primeiro e o botão "Compartilhar MP4" aparece em seguida, em vez de abrir o compartilhamento sozinho.

Nome do arquivo: `topbr-<jogo>-<período>-animacao[-<raça>]-<formato>.mp4`, com a raça sem acentos e em minúsculas.

### 4.9. Mensagens para quem usa

- Durante a geração: `Gerando MP4… 42%`, `Gerando MP4 pelo codificador do site… 42%`, `Gravando WebM… 42%`.
- Pronto: `MP4 pronto (0,7 MB, 1080×1080). Pode mandar no WhatsApp, Instagram e X.`
- Antes de clicar, o texto explica o que este navegador vai fazer (rápido pelo WebCodecs, 10 a 30 s pelo WASM,
  tempo real pelo gravador, ou "este navegador não gera MP4").
- Sem MP4: aviso em português simples com o **motivo provável** de cada etapa (por exemplo, "O codificador de vídeo
  embutido no navegador diz aceitar MP4, mas não entregou um vídeo utilizável (comum no Firefox).").
- Os erros técnicos vão para o console (`[Top BR] … falhou:`) e, só quando o MP4 não sai, para um bloco recolhido
  **"Detalhe técnico"** na tela. Se uma tentativa posterior der certo, a lista é apagada.
- O status usa `role="status"` e `aria-live="polite"`, e a prévia respeita `prefers-reduced-motion` (mostra o
  quadro final parado).

---

## 5. Armadilhas e erros conhecidos

| Problema | Sintoma | Solução usada |
| --- | --- | --- |
| **Firefox: `decoderConfig` nulo** | `muxer.finalize()` quebra; erro sobre configuração ausente | Modo `annexb` + `montarAvcC` (seção 4.4); se não houver SPS/PPS, reserva WASM |
| **Firefox: nem SPS/PPS nos quadros** | `SemConfigH264: … sem SPS/PPS no quadro` | Codificador WASM |
| **Metadados incompletos no Firefox (`colorSpace`, `decoderConfig`)** | O `meta` do primeiro quadro vem nulo ou sem os campos esperados | O código não depende de `colorSpace`: fora do caminho "avc" normal, monta o `decoderConfig` à mão só com `codec`, `codedWidth`, `codedHeight` e `description` |
| **WebCodecs só em contexto seguro** | `VideoEncoder is not defined` em `file://`, `http://` de outra máquina ou `about:blank` | Testar em `localhost` ou HTTPS. O código trata como "sem WebCodecs" e vai para o WASM |
| **Canvas contaminado** | `SecurityError` ao exportar (`getImageData`, `VideoFrame`) | Todas as fotos vêm do próprio site, já em data URI (`/cartoes/dados/<jogo>-fotos.json`). Nunca desenhar imagem de outro domínio sem CORS |
| **Lint reprovando o vendor** | `npm run lint` falha no `h264-mp4-encoder.web.js` minificado e trava o deploy (o workflow roda lint antes do build) | `globalIgnores(["public/vendor/**"])` no `eslint.config.mjs` |
| **GitHub Pages é estático e fica em subpasta** | `404` ao baixar o `.js` do WASM ou o JSON das fotos | Prefixar tudo com `NEXT_PUBLIC_BASE_PATH` (`/top-br` no deploy); `output: "export"` no Next |
| **Arquivo WASM grande (~1,7 MB)** | Página pesada se for importado direto | Carregar por `<script>` só quando o WebCodecs falha |
| **Memória** | Aba trava em celular fraco | `quadro.close()`, fila limitada a 8, `cod.delete()` no `finally`, `URL.revokeObjectURL` |
| **WhatsApp / iPhone** | Vídeo não abre ou abre sem imagem | Usar H.264 4:2:0 de 8 bits em MP4. Baseline é o mais compatível; High também abre. WebM e VP9 não servem |
| **faststart** | Vídeo só começa a tocar depois de baixar tudo | WebCodecs: `fastStart: "in-memory"` no `mp4-muxer` (moov no início). **O WASM grava o moov no fim**; se precisar, `ffmpeg -i in.mp4 -c copy -movflags +faststart out.mp4` |
| **Tamanho** | — | 8 Mbit/s é o teto; como a animação tem fundo liso, o resultado real fica em ~0,5 a 1,2 MB para ~10 s |
| **Tamanho ímpar** | Codificador recusa | Largura e altura sempre pares (4:2:0) |
| **`mp4-muxer` descontinuado** | Aviso no `npm install` | Funciona; em projeto novo, considerar o Mediabunny |
| **MediaRecorder em aba escondida** | Vídeo picotado ou mais longo | Só como reserva; pedir para manter a aba aberta |

---

## 6. Como testar

### 6.1. Rodar local

```bash
npm ci
npm run dev           # http://localhost:3000 (localhost conta como contexto seguro)
npm run lint          # o mesmo que o deploy roda
NEXT_PUBLIC_BASE_PATH=/top-br npm run build   # simula o GitHub Pages; a saída fica em out/
```

Abra o Estúdio, escolha "Animação do top 15 (MP4 e GIF)" e clique em **Baixar MP4** no feed e no stories.

### 6.2. Testar automaticamente no Chromium (Playwright)

```js
const { chromium } = require("playwright");
const b = await chromium.launch();
const p = await b.newPage({ acceptDownloads: true });
await p.goto("http://localhost:3000/cartoes/"); // Estúdio; escolha o modelo da animação antes do clique
const [download] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name: "Baixar MP4" }).click()]);
await download.saveAs("saida.mp4");
await b.close();
```

### 6.3. Simular o Firefox

O jeito mais direto é forçar as reservas no Chromium, antes de a página carregar (esboços: adapte e confira no
"Detalhe técnico" e no console qual caminho foi usado):

```js
// sem WebCodecs → testa o WASM
await p.addInitScript(() => { delete window.VideoEncoder; delete window.VideoFrame; });

// WebCodecs "como no Firefox": entrega os quadros, mas sem decoderConfig → testa annexb/avcC
await p.addInitScript(() => {
  const Orig = window.VideoEncoder;
  window.VideoEncoder = class extends Orig {
    constructor(init) {
      super({ ...init, output: (chunk, meta) => init.output(chunk, meta ? { ...meta, decoderConfig: null } : meta) });
    }
  };
});
```

Também dá para testar só o codificador WASM numa página vazia: `p.addScriptTag({ path: "public/vendor/h264-mp4-encoder.web.js" })`
e chamar `HME.createH264MP4Encoder()` no `p.evaluate`. Com o Playwright instalado com Firefox (`npx playwright
install firefox`), o teste da seção 6.2 roda no Firefox de verdade.

### 6.4. Validar o arquivo com ffprobe / ffmpeg

```bash
# codec, perfil, formato de pixel, tamanho, fps e número de quadros
ffprobe -v error -show_entries stream=codec_name,profile,level,pix_fmt,width,height,r_frame_rate,nb_frames \
        -show_entries format=duration,size,bit_rate -of compact saida.mp4

# faststart: "moov" deve aparecer antes de "mdat"
ffprobe -v trace saida.mp4 2>&1 | grep -o "type:'\(ftyp\|moov\|mdat\)'" | head -3

# decodifica tudo e acusa qualquer quadro quebrado (sem saída = ok)
ffmpeg -v error -i saida.mp4 -f null -

# tira um quadro para conferir visualmente (o do segundo 5)
ffmpeg -v error -ss 5 -i saida.mp4 -frames:v 1 quadro.png
```

Esperado: `codec_name=h264`, perfil `High`/`Main`/`Baseline`, `pix_fmt` `yuv420p` ou `yuvj420p`, 30/1 fps,
1080×1080 ou 1080×1920, e nenhum erro no `ffmpeg -f null`.

Se precisar entregar a outra plataforma um arquivo "à prova de tudo":

```bash
ffmpeg -i saida.mp4 -c:v libx264 -profile:v baseline -pix_fmt yuv420p -movflags +faststart saida-compat.mp4
```

### 6.5. Teste final no celular

Mandar o arquivo para si mesmo no WhatsApp, abrir no iPhone (Fotos e WhatsApp), subir como rascunho no Instagram
(feed e stories) e testar o botão **Compartilhar MP4** no Android e no iPhone.

---

## 7. Parâmetros ajustáveis

Todos em `src/components/GeradorGif.tsx`:

| Parâmetro | Valor atual | Efeito |
| --- | --- | --- |
| `FPS_VIDEO` | 30 | Quadros por segundo do MP4/WebM (e GOP = 2 × FPS) |
| `FPS_GIF` | 15 | Quadros por segundo nas transições do GIF |
| `FORMATOS` | feed 1080×1080, stories 1080×1920 | Tamanhos de saída (sempre pares) |
| `bitrate` em `configH264` | 8 000 000 | Teto de bits do WebCodecs |
| `kbps` do WASM | 8000 | Teto de bits do codificador WASM |
| `speed` do WASM | 10 | 0 a 10: mais alto é mais rápido e um pouco pior |
| `groupOfPictures` / `keyFrame: i % (FPS*2)` | 60 | Distância entre quadros-chave |
| `videoBitsPerSecond` do MediaRecorder | 8 000 000 | Qualidade do WebM/MP4 em tempo real |
| `PERFIS_H264` | High → Main → Baseline → Baseline 4.2 | Ordem de tentativa |
| `MIMES_WEBM` / `MIMES_MP4` | vp9 → vp8 → webm / avc1.42E01E → avc1 → mp4 | Ordem do MediaRecorder |
| Fila do encoder | 8 | Equilíbrio entre velocidade e memória |
| Escala do GIF | 0,5 | Resolução do GIF |
| `INTRO`, `TRANSICAO`, `PAUSA`, `FINAL`, `CAPA`, `SAIDA_CAPA`, `FUSAO_LOOP` | 1,2 / 0,9 / 0,3 / 3 / 1,2 / 0,35 / 0,4 s | Ritmo e duração da animação |

---

## 8. Checklist para um projeto novo

- [ ] Função `desenhar(ctx, t)` determinística, que só depende de `t`.
- [ ] Fontes e imagens carregadas antes do primeiro quadro; imagens do próprio domínio (ou data URI).
- [ ] Tamanhos pares; nível H.264 que cubra o maior formato (4.0 para 1080×1920 a 30 fps).
- [ ] `isConfigSupported` para cada perfil, refeito quando o tamanho muda.
- [ ] `VideoEncoder` + `mp4-muxer` com `fastStart: "in-memory"`; `timestamp`/`duration` em microssegundos pelo índice.
- [ ] `quadro.close()`, fila limitada, `flush()` e `close()` no `finally`.
- [ ] Caminho `annexb` + `avcC` montado à mão para navegadores sem `decoderConfig`.
- [ ] Reserva WASM carregada sob demanda, com licença MIT junto e fora do lint.
- [ ] Reserva MediaRecorder (MP4 e WebM) com `isTypeSupported`.
- [ ] Caminhos com o `basePath` do site (GitHub Pages em subpasta).
- [ ] Mensagens em português simples; erros técnicos no console e num "Detalhe técnico" recolhido.
- [ ] Download por `URL.createObjectURL` + `revokeObjectURL`; botão Compartilhar só se `canShare({ files })`.
- [ ] Testes: Chromium normal, Chromium sem WebCodecs, Chromium sem `decoderConfig`, Firefox real se possível.
- [ ] `ffprobe` (h264, 4:2:0, fps, tamanho, moov antes do mdat) e `ffmpeg -f null` sem erros.
- [ ] Teste final no WhatsApp, iPhone e Instagram.
