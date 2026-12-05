# Top BR

Site com o ranking dos melhores jogadores brasileiros de RTS: Warcraft III, Age of Mythology, Age of Empires II, Age of Empires IV e StarCraft II. Mostra posição, rating (MMR no Warcraft III e no StarCraft II, ELO nos demais), variações de posição e de rating (24 horas, 7 dias e 30 dias) e gera cartões em PNG para feed e stories.

Os dados são reais: um workflow do GitHub Actions coleta os rankings a cada 6 horas e grava o histórico em `dados/` (veja [Coleta de dados](#coleta-de-dados)).

## Rodando localmente

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de produção
npm run lint
```

Requer Node.js 20 ou mais recente. O build gera o site estático em `out/`.

## Publicação no GitHub Pages

O workflow `.github/workflows/pages.yml` roda lint e build em todo pull request e, a cada push no `main`, publica `out/` no GitHub Pages. Em Settings > Pages, a fonte precisa estar como **GitHub Actions**. Como o site fica em `https://<usuário>.github.io/top-br/`, o workflow define `NEXT_PUBLIC_BASE_PATH=/top-br`. Para testar localmente com o mesmo caminho:

```bash
NEXT_PUBLIC_BASE_PATH=/top-br npm run build
```

## Coleta de dados

O site continua estático. Quem busca os dados é o workflow `.github/workflows/coleta.yml`, que roda a cada 6 horas (e pode ser disparado à mão em Actions > Coletar rankings > Run workflow):

1. `scripts/coletar.ts` consulta cada fonte (um adaptador por jogo em `scripts/fontes/`) e grava um snapshot em `dados/snapshots/<jogo>/<AAAA-MM-DDTHH>.json`.
2. Se algo mudou, faz commit na `main` e dispara o `pages.yml`, que gera o site de novo com os dados novos.
3. O build lê os snapshots (`src/lib/dados.ts`) e calcula posição BR e variações de 24 h, 7 dias e 30 dias.

| Jogo | Fonte | O que é lido |
| --- | --- | --- |
| AoE4 | [aoe4world](https://aoe4world.com/api) | Ranqueado solo filtrado por `country=br` (2 páginas de 50) + contas da lista curada; civilização mais jogada das 50 primeiras (até 10 perfis por coleta, guardado em `dados/cache/`) |
| AoE2 | API da World's Edge (`aoe-api.worldsedgelink.com`, referência no [LibreMatch](https://librematch.github.io/wiki/reference)) | O 1v1 Random Map inteiro uma vez por dia (cerca de 46 mil contas, 232 chamadas); nas outras coletas, os 5.000 primeiros mais os brasileiros que a leitura completa achou abaixo deles (`dados/cache/aoe2-br-completo.json`, buscados com `GetPersonalStat`), filtrando país BR + contas da lista curada fora do corte. Foto da Steam (pelo `proxysteamuserrequest` da própria API) e civilização mais usada nas partidas 1v1 recentes (`getRecentMatchHistory`, nome pela lista `races` do `getAvailableLeaderboards`), renovadas aos poucos e guardadas em `dados/cache/aoe2-perfis.json` |
| WC3 | W3Champions (`website-backend.w3champions.com`) | Todas as ligas 1v1 da temporada atual nos gateways Europa e América, filtrando país BR; raça da conta de maior MMR; posição mundial calculada pelo MMR entre as contas lidas. Retrato escolhido no W3Champions (vem no próprio ladder; a imagem é usada direto do servidor deles) |
| AoM | API da World's Edge (`athens-live-api.worldsedgelink.com`, não documentada; respondeu em 28/11/2026) | O ranking inteiro da Supremacia 1v1, filtrando país BR + contas da lista curada. Foto da Steam e deus mais usado, do mesmo jeito que no AoE2 (`dados/cache/aom-perfis.json`) |
| SC2 | [Ladder da CBSC2](https://www.cecesports.com/cbsc2/ladder) (Circuito Brasileiro de StarCraft II; JSON público em `www.cecesports.com/api/ladder`, sem chave; sem robots.txt e termos de uso que permitem uso não comercial, conferidos em 29/11/2026) | Toda a ladder (só jogadores da comunidade brasileira que se inscreveram pela Battle.net). Cada usuário aparece uma vez por conta/raça; fica a entrada de maior MMR. A fonte não traz vitórias, derrotas, posição mundial, foto nem id da Battle.net. A posição mundial é **estimada**: a coleta procura o MMR de cada conta no ladder 1v1 mundial do [SC2Pulse](https://sc2pulse.nephest.com) (Américas, Europa, Coreia e China; uma chamada por MMR, pelo cursor de paginação da API) e usa a posição desse MMR. O SC2Pulse conta cada raça de cada conta, então por jogador a posição seria de 5% a 15% melhor. Só ganha posição quem jogou a temporada atual (a CBSC2 deixa na ladder o último MMR de temporadas anteriores). O site mostra essas posições como "~#145". Raça e liga ficam no snapshot, mas a raça não aparece no site. A fonte antiga (SC2Pulse, só 9 profissionais) está em `scripts/fontes/sc2pulse.ts`; o site só usa os snapshots da fonte atual de cada jogo |

**Fotos e ícones.** Nenhuma imagem de terceiros é baixada para o repositório: as fotos são usadas direto da URL que a fonte entrega (Steam, aoe4world, W3Champions) e, se não carregarem, o site mostra as iniciais. Nos cartões PNG, cada foto é conferida no build e só entra se for PNG ou JPEG válido (`src/lib/fotos-cartao.ts`). Os ícones das raças do WC3 são desenhos próprios (`src/lib/icones-faccao.ts`); civilizações e deuses usam o selo colorido, sem arte oficial dos jogos.

Regras de uso: User-Agent genérico do projeto (`top-br-coleta/1.0`), pausa entre chamadas, novas tentativas com espera e nenhuma varredura completa das bases. Nenhum dado pessoal além do que os ladders já mostram publicamente.

**Se uma fonte falhar**, os snapshots antigos dela ficam como estão, o erro vai para `dados/estado.json` e os outros jogos seguem normalmente. Na segunda falha seguida o workflow abre uma issue no repositório. O deploy do site não depende da coleta.

**Histórico.** Snapshots com mais de 35 dias viram um ponto por dia em `dados/historico/<jogo>.json`, para o repositório não crescer demais. As variações só aparecem quando existe uma coleta perto do início do período (folga de 6 h no 24 h e de 12 h no 7 e 30 dias) e da mesma temporada; antes disso o site mostra "–" (sem dados ainda). Para o AoE4, `scripts/reconstruir-aoe4.ts` preenche os 30 dias anteriores à primeira coleta com o `rating_history` do perfil de cada conta no aoe4world (um horário só ganha snapshot se pelo menos 60% das contas tiverem rating nele) (marque "Preencher os 30 dias anteriores do AoE4" ao disparar o workflow; só precisa rodar uma vez).

### Cartões de jogador: gerados no navegador

Os cartões de ranking (top 15, quem subiu, quem caiu, capas) saem no build. Os maiores ganhos e perdas de ELO/MMR (cartões "Quem subiu", "Quem caiu" e "Ganhos e perdas", "Mais ELO ganho" do painel Hoje, do relatório do dia e dos destaques) consideram o **top 200** brasileiro de cada jogo (`TAMANHO_VARIACOES` em `src/lib/ranking.ts`); as subidas e quedas de posição continuam no top 100. A tabela de cada jogo abre com o top 100 e o botão "Mostrar mais" baixa do 101 ao 200 sob demanda (`/ranking-extra/<jogo>.json`, `TAMANHO_AMPLIADO`); a página Jogadores e a busca mostram posição e rating até o top 200. A carta colecionável do jogador é gerada **na hora, no navegador**, para qualquer jogador do top 100 de cada jogo: no perfil (botão "Baixar carta") e no Estúdio de cartões (modelo Carta do jogador).

- O desenho é o mesmo dos PNGs do build (`src/lib/cartoes-desenho.tsx`, desenhado pelo Satori). Ele não lê dados nem arquivos: pergunta tudo a `src/lib/recursos-cartao.ts`, que no build é preenchido por `recursos-servidor.ts` e no navegador por `gerador-cartao.ts`.
- O navegador só baixa o gerador quando alguém pede um cartão: o JSON do jogo (`/cartoes/dados/<jogo>.json`, ranking dos 3 períodos, séries e ícones), as fotos já conferidas no build (`/cartoes/dados/<jogo>-fotos.json`, só se o jogador tiver foto) e as fontes (`/cartoes/gerador/`). Nada é buscado fora do site.
- O PNG é feito pelo próprio navegador (SVG desenhado num canvas). Se o navegador não deixar, cai no resvg em WebAssembly (`/cartoes/gerador/resvg.wasm`, ~1,4 MB, só baixado nesse caso).

**Cartão pré-gerado com link fixo (opcional): `dados/cartoes-jogador.json`.** Quem estiver na lista também ganha os PNGs no build, com URL fixa (7 PNGs por jogador; tire da lista depois de usar para o build continuar rápido). Inclua `{ "jogo": "sc2", "slug": "master-sc2" }` (o slug é o final da URL do perfil) e salve na `main`. A fila de pedidos por issues (rótulo `pedido-cartao`, workflow `pedido-cartao.yml`) continua ligando e desligando itens dessa lista, mas não aparece mais no site: abra o pedido direto em Issues → New issue no GitHub.

### Quem entra no ranking: `dados/jogadores.json`

```json
{
  "regra": "pais",
  "jogadores": [
    {
      "nick": "Nome exibido",
      "uf": "SP",
      "fotoUrl": "https://... (opcional)",
      "contas": [
        { "jogo": "aoe4", "idExterno": "1234567" },
        { "jogo": "wc3", "idExterno": "Nome#1234" }
      ]
    }
  ],
  "excluir": [{ "jogo": "aoe2", "idExterno": "7654321", "motivo": "não é brasileiro" }]
}
```

- `regra: "pais"` (padrão atual): entra toda conta com país BR no perfil da fonte, mais as contas de `jogadores`, menos as de `excluir`.
- `regra: "lista"`: entram só as contas de `jogadores`. É só trocar o valor; não precisa coletar de novo, porque os snapshots guardam o país de cada conta e o filtro é aplicado no build.
- A lista curada tem prioridade: define nick, UF e foto, junta contas de jogos diferentes num só perfil e dá o selo ✔. A coleta também busca as contas da lista que não têm bandeira BR (no WC3, só se elas estiverem no ladder).
- `idExterno` é o `profile_id` (AoE2, AoE4 e AoM, o número na URL do perfil no aoe4world ou no aoe2insights) ou a BattleTag (WC3). No SC2 é `cbsc2-<userId>`, com o `userId` do jogador no JSON da ladder da CBSC2 (`/api/ladder`); quem não está inscrito na ladder não aparece.
- A UF não vem de nenhuma API: só aparece para quem estiver na lista com `uf`.

Para rodar a coleta localmente (Node 22, sem dependências):

```bash
node --experimental-strip-types scripts/coletar.ts aoe4   # ou sem argumentos para os quatro jogos
```

## Páginas

| Rota | O que mostra |
| --- | --- |
| `/` | Destaques da semana somando os jogos, top 5 de cada jogo com mini gráfico e destaques da semana por jogo |
| `/ranking/[jogo]` | Ranking brasileiro do jogo (`wc3`, `aom`, `aoe2`, `aoe4`, `sc2`): números do topo, pódio do top 3, setas, mini gráfico de rating (ELO ou MMR), selo de raça/civilização e destaques do período |
| `/ranking/[jogo]/[periodo]` | O mesmo ranking aberto em `24h`, `7d` ou `30d`. O filtro troca o período sem recarregar e as linhas deslizam da posição antiga para a atual |
| `/jogador/[slug]` | Perfil: ELO ou MMR, posição BR e mundial, melhor posição, pico, gráfico de 30 dias e últimas partidas em cada jogo |
| `/jogadores` | Lista de todos os jogadores acompanhados |
| `/cartoes` | Estúdio de cartões: escolhe jogo, período e modelo, baixa o PNG e copia a legenda |
| `/cartoes/imagem/[jogo]/[periodo]/[modelo]/[formato].png` | O PNG do cartão (`top10`, `subiu`, `caiu`; `stories` 1080×1920, `feed` 1080×1080 ou `horizontal` 1920×1080) |
| `/sobre` | Como o ranking funciona, fontes e regra de nacionalidade |

## Estrutura

```
src/
  app/                  rotas (Next.js App Router)
  components/           cabeçalho, tabela, destaques, gráfico, estúdio de cartões
  lib/
    tipos.ts            modelo de dados: Jogo, Jogador, Conta, Snapshot, Entrada do ranking
    tipos-coleta.ts     formato dos arquivos em dados/ (snapshots, estado, lista curada)
    jogos.ts            os quatro jogos e os períodos
    dados.ts            lê dados/ no build, aplica a regra de quem entra e monta jogadores, contas e snapshots
    ranking.ts          ranking e variações calculados a partir dos snapshots
    destaques.ts        cálculo dos destaques (roda no servidor e no navegador)
    faccoes.ts          cores dos selos de raça, deus e civilização
    marca.ts            marca e assinatura do Max (rodapé e cartões)
    cartoes.tsx         layout dos cartões (ImageResponse) e legendas
    cartoes-config.ts   modelos, formatos e URLs dos cartões (usado também no navegador)
scripts/
  coletar.ts            coleta de todos os jogos (roda no GitHub Actions)
  reconstruir-aoe4.ts   preenche 30 dias de histórico do AoE4
  fontes/               um adaptador por fonte (aoe4, aoe2, wc3, aom, sc2, worldsedge)
dados/
  jogadores.json        lista curada e regra de quem entra (editável)
  snapshots/<jogo>/     uma coleta por arquivo
  estado.json           última coleta e erros de cada fonte
assets/fonts/           fontes usadas nos PNGs (Barlow Condensed e Inter, licença OFL)
```

As variações seguem a documentação inicial: variação de posição = posição anterior − posição atual (positivo = subiu), variação de ELO = ELO atual − ELO anterior, sempre contra o snapshot mais próximo do início da janela. A posição BR é recalculada em cada snapshot com a regra de hoje, então incluir ou excluir alguém não faz os outros "caírem".

## Visual

- Cada jogo tem uma cor de identidade (`cor` em `src/lib/jogos.ts`), aplicada pela variável CSS `--jogo`.
- O avatar (`src/components/Avatar.tsx`) recebe `fotoUrl`: quando a fonte trouxer a foto, basta preencher `Jogador.fotoUrl`; sem foto ou se ela falhar, mostra as iniciais. A sigla do estado vem de `Jogador.uf`, preenchida pela lista curada. Nos cartões em PNG, caracteres fora do alfabeto latino (emoji, cirílico, chinês) saem do nick, porque as fontes dos cartões não os cobrem.
- As animações respeitam `prefers-reduced-motion`.

## Stack

Next.js 16 (App Router, export estático), React 19 e TypeScript, sem banco: os dados ficam em JSON no próprio repositório. Todas as páginas e cartões são gerados no build, então o site roda em qualquer hospedagem estática.
