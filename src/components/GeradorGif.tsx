"use client";

// Animação do ranking: o top 15 subindo e descendo ao longo do período, desenhado num canvas
// no navegador. O MP4 (WebCodecs + mp4-muxer, H.264) e o WebM (MediaRecorder) são
// gerados sob demanda, sem nenhum arquivo pré-gerado no build nem servidor. O MP4 é o formato que abre
// no WhatsApp, no iPhone e no Instagram; quando o navegador não tem codificador H.264 no WebCodecs,
// tenta o MediaRecorder em MP4 (tempo real). Se o navegador codifica mas não entrega a configuração do
// decodificador, o avcC é montado a partir dos quadros (ver lib/h264.ts). Se ainda assim o WebCodecs falhar (Firefox),
// usa o codificador H.264 em WebAssembly de public/vendor (h264-mp4-encoder, MIT). Sem MP4 de jeito nenhum,
// grava o WebM automaticamente e avisa em palavras simples. As fotos vêm do <jogo>-fotos.json do próprio site (as mesmas
// dos cartões, já embutidas em data URI): imagem de outro site "contaminaria" o canvas e bloquearia
// a exportação. Sem foto, o avatar mostra o "?" (ou a raça, no SC2);
// no WC3 (e no SC2 com foto) o ícone da raça vai entre a foto e o nick.

import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { codecDoSps, montarAvcC, normalizarQuadro } from "@/lib/h264";
import { useEffect, useMemo, useRef, useState } from "react";
import type { DadosAnimacao } from "@/lib/animacao";
import { COR_CAI, COR_SOBE, LOGO_CHEVRONS, LOGO_SOMBRA } from "@/lib/marca";
import { carregarFontesVideo, fontesVideo } from "@/lib/fontes-video";
import { FUNDO_BASE, pintarHexagonos } from "@/lib/fundo-hex";
import { useVersaoCartoes } from "./PilulaColeta";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const TOP = 15;
/**
 * Encerramento (formatos com loop): a tabela fica parada na última coleta, sai em cascata e a capa
 * entra por cima, parada até o fim do vídeo. A capa começa a entrar um pouco antes da tabela terminar de sair,
 * para não ficar um quadro vazio entre as duas.
 */
const SOBREPOE_SAIDA = 0.15;
/**
 * Bandeira do Brasil (proporção 10:7, o mesmo desenho da BandeiraBR dos PNGs) com o canto em `x, y` e largura `w`.
 */
function pintarBandeiraBR(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const h = w * 0.7;
  const k = w / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  retangulo(ctx, 0, 0, 100, 70, 9);
  ctx.fillStyle = "#009c3b";
  ctx.fill();
  ctx.fillStyle = "#ffdf00";
  ctx.beginPath();
  ctx.moveTo(50, 7);
  ctx.lineTo(93, 35);
  ctx.lineTo(50, 63);
  ctx.lineTo(7, 35);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#002776";
  ctx.beginPath();
  ctx.arc(50, 35, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fill(new Path2D("M34.6 31.5 Q50 27 65.6 37.5 L65 40 Q50 30 34.2 34.2 Z"));
  ctx.restore();
  ctx.save();
  retangulo(ctx, x, y, w, h, 9 * k);
  ctx.lineWidth = Math.max(1, w * 0.02);
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.stroke();
  ctx.restore();
}

/** O tempo que a capa de abertura leva para sumir. */
const SAIDA_CAPA = 0.35;
/** Zona segura do stories (px): o Instagram cobre o topo e a base (a mesma regra dos PNGs). */
const STORIES_TOPO = 250;
const STORIES_BASE = 340;
/**
 * Zona segura do Shorts/Reels (px, em 1080×1920): Instagram Reels, YouTube Shorts e TikTok cobrem o topo (abas),
 * a direita (curtir, comentar, compartilhar, salvar, menu) e a base (autor, legenda, música e barra de navegação).
 * Margem direita bem maior que a esquerda e base de 440 px, pedido do Max em 06/12/2026 depois do Reel do AoE2.
 */
const SHORTS_ZONA = { esq: 72, dir: 150, topo: 250, base: 440 };
const FPS_VIDEO = 30;

type Formato = "feed" | "stories" | "shorts";
const FORMATOS: Record<Formato, { largura: number; altura: number; rotulo: string }> = {
  stories: { largura: 1080, altura: 1920, rotulo: "Stories 9:16" },
  feed: { largura: 1080, altura: 1080, rotulo: "Feed 1:1" },
  shorts: { largura: 1080, altura: 1920, rotulo: "Shorts / Reels 9:16" },
};
/** Formatos verticais (mesmo desenho e mesma zona segura do stories). */
const vertical = (formato: Formato) => formato !== "feed";

/**
 * Ritmo de cada formato, em segundos: capa de abertura, entrada da lista, cada transição entre coletas,
 * pausa em cada coleta, ranking final parado, saída da tabela, entrada da capa final e capa final parada.
 * Shorts (YouTube Shorts / Instagram Reels): transições mais lentas e o ranking final segurado bem mais tempo
 * antes da capa de RANKING DO DIA/SEMANA/MÊS. Com o máximo de 8 coletas fica em ~35 s (o Shorts aceita até 60 s).
 */
type Ritmo = { capa: number; intro: number; transicao: number; pausa: number; finalParado: number; saidaTabela: number; entradaEncerramento: number; encerramento: number };
const RITMO_PADRAO: Ritmo = { capa: 1.2, intro: 1.2, transicao: 0.9, pausa: 0.3, finalParado: 2.2, saidaTabela: 0.6, entradaEncerramento: 0.4, encerramento: 1.3 };
const RITMO: Record<Formato, Ritmo> = {
  feed: RITMO_PADRAO,
  stories: RITMO_PADRAO,
  shorts: { capa: 2, intro: 1.6, transicao: 1.8, pausa: 1.2, finalParado: 6, saidaTabela: 0.8, entradaEncerramento: 0.5, encerramento: 2.5 },
};

const fmt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
// A animação internacional (inglês) mostra os horários em UTC (pedido do Max), com timeZone fixo para não
// depender do fuso do navegador; o top BR segue no horário de Brasília.
const fmtEn = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
/** "29/11 às 17:30" ou, na animação internacional (inglês), "Nov 29, 20:30" (UTC). */
const dataCurta = (iso: string, d?: DadosAnimacao) => (d?.idioma === "en" ? fmtEn.format(new Date(iso)) : fmt.format(new Date(iso)).replace(",", " às"));
const fmtHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const fmtHoraUtc = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
/** Fuso escrito depois dos horários: UTC no internacional, BRT (Brasília) no top BR. */
const fuso = (d: DadosAnimacao) => (d.idioma === "en" ? " UTC" : " BRT");
/** Hora da etiqueta da linha do tempo: "17:30 BRT" no top BR, "20:30 UTC" no internacional. */
const horaCurta = (iso: string, d: DadosAnimacao) => (d.idioma === "en" ? fmtHoraUtc : fmtHora).format(new Date(iso)) + fuso(d);
const fmtDiaPt = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "America/Sao_Paulo" });
const fmtDiaEn = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const diaCurto = (iso: string, d: DadosAnimacao) => (d.idioma === "en" ? fmtDiaEn : fmtDiaPt).format(new Date(iso)).toUpperCase();

/** Textos desenhados na animação: português no top 15 BR, inglês no top 15 internacional. */
const TEXTOS = {
  pt: { jogador: "JOGADOR", posicao: "±POS", novo: "NOVO", agora: "AGORA", dados: "Dados", de: "de", a: "a", ranking: "RANKING BR" },
  en: { jogador: "PLAYER", posicao: "±RANK", novo: "NEW", agora: "NOW", dados: "Data", de: "from", a: "to", ranking: "WORLD RANKING" },
};
const textos = (d: DadosAnimacao) => TEXTOS[d.idioma ?? "pt"];

const suave = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/**
 * O visual de cada formato (escolhido pelo Max a partir das prévias de 30/11/2026).
 * Feed: fontes maiores, cabeçalho compacto, top 3 em ouro/prata/bronze, fotos maiores com aro e colunas com rótulo.
 * Feed e stories: capa de abertura, variação em pílulas, entrada em cascata, fundo rico, ícone do jogo e loop sem tranco.
 */
const VISUAL: Record<
  Formato,
  { fontesMaiores: boolean; cabecalhoCompacto: boolean; podio: boolean; fotosGrandes: boolean; colunas: boolean; pilulas: boolean; capa: boolean; cascata: boolean; fundoRico: boolean; icone: boolean; loop: boolean }
> = {
  feed: { fontesMaiores: true, cabecalhoCompacto: true, podio: true, fotosGrandes: true, colunas: true, pilulas: true, capa: true, cascata: true, fundoRico: true, icone: true, loop: true },
  stories: { fontesMaiores: false, cabecalhoCompacto: false, podio: false, fotosGrandes: false, colunas: false, pilulas: true, capa: true, cascata: true, fundoRico: true, icone: true, loop: true },
  shorts: { fontesMaiores: false, cabecalhoCompacto: false, podio: false, fotosGrandes: false, colunas: false, pilulas: true, capa: true, cascata: true, fundoRico: true, icone: true, loop: true },
};

/** Segundos até a lista aparecer (a capa de abertura vem antes). */
const inicioLista = (formato: Formato) => (VISUAL[formato].capa ? RITMO[formato].capa : 0);

/**
 * Marcos de tempo da animação: `fimLista` (chega à última coleta), `saida` (a tabela começa a sair),
 * `encerramento` (a capa final começa a entrar) e `total`. Sem loop, a tabela fica parada até o fim.
 */
function tempos(d: DadosAnimacao, formato: Formato) {
  const r = RITMO[formato];
  const fimLista = inicioLista(formato) + r.intro + Math.max(0, d.quadros.length - 1) * (r.transicao + r.pausa);
  if (!VISUAL[formato].loop) return { fimLista, saida: Infinity, encerramento: Infinity, total: fimLista + r.finalParado };
  const saida = fimLista + r.finalParado;
  const encerramento = saida + r.saidaTabela - SOBREPOE_SAIDA;
  return { fimLista, saida, encerramento, total: encerramento + r.entradaEncerramento + r.encerramento };
}

function duracao(d: DadosAnimacao, formato: Formato) {
  return tempos(d, formato).total;
}

/** Em que ponto da animação estamos: índice do quadro-chave (fracionário durante a transição). */
function progresso(d: DadosAnimacao, t: number, formato: Formato) {
  const k = d.quadros.length;
  const { intro, transicao, pausa } = RITMO[formato];
  let resto = t - inicioLista(formato) - intro;
  if (resto <= 0 || k < 2) return 0;
  for (let i = 0; i < k - 1; i++) {
    if (resto < transicao) return i + suave(resto / transicao);
    resto -= transicao;
    if (resto < pausa) return i + 1;
    resto -= pausa;
  }
  return k - 1;
}

/** Chave do ícone do jogo no mapa de imagens (fica em `foto`). */
const ICONE_JOGO = "#icone-jogo";

type Imagens = Map<string, { foto: HTMLImageElement | null; raca: HTMLImageElement | null; bandeira?: HTMLImageElement | null }>;
/** Chave do ícone da raça do título (animação por raça) no mapa de imagens. */
const ICONE_TITULO = "__raca-titulo";
/** Chave da logo da Onimaru (rodapé do internacional de AoE2) no mapa de imagens. */
const LOGO_PARCEIRO = "__logo-parceiro";

function abrirImagem(src: string): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = src;
  });
}

/** Baixa o <jogo>-fotos.json; null se não veio (rede instável, publicação em andamento, JSON cortado). */
async function buscarFotos(jogoId: string, versao: string): Promise<Record<string, string> | null> {
  // Com a versão dos cartões no ar, o navegador não usa o JSON de fotos de uma coleta anterior. Se o
  // pedido com a versão falhar (ex.: o GitHub Pages ainda espalhando a publicação nova), tenta sem ela.
  const urls = [`${BASE}/cartoes/dados/${jogoId}-fotos.json${versao ? `?v=${encodeURIComponent(versao)}` : ""}`];
  if (versao) urls.push(`${BASE}/cartoes/dados/${jogoId}-fotos.json`);
  for (const url of urls) {
    try {
      const r = await fetch(url);
      if (r.ok) return (await r.json()) as Record<string, string>;
    } catch {
      // tenta a próxima
    }
  }
  return null;
}

/**
 * Foto e ícone da raça de cada jogador da animação, por id da conta. Falhas viram o "?".
 * `fotosOk` = false quando o JSON das fotos não veio: o gerador tenta de novo em seguida, em vez de
 * deixar a animação inteira com "?" até alguém recarregar a página (o que aconteceu no 48 h do WC3
 * em 17/12/2026, aberto logo depois de uma publicação).
 */
async function carregarImagens(d: DadosAnimacao, versao: string): Promise<{ imagens: Imagens; fotosOk: boolean }> {
  const saida: Imagens = new Map();
  let fotos: Record<string, string> = {};
  let fotosOk = true;
  if (d.jogadores.some((j) => j.fotoUrl)) {
    const r = await buscarFotos(d.jogoId, versao);
    if (r) fotos = r;
    else fotosOk = false;
  }
  const icone = await abrirImagem(`${BASE}/icones/jogos/${d.jogoId}.webp`);
  saida.set(ICONE_JOGO, { foto: icone, raca: null });
  await Promise.all(
    d.jogadores.map(async (j) => {
      const dado = j.fotoUrl ? fotos[j.fotoUrl] : undefined;
      const [foto, raca, bandeira] = await Promise.all([
        dado ? abrirImagem(dado) : null,
        j.racaIcone ? abrirImagem(j.racaIcone) : null,
        j.bandeira ? abrirImagem(j.bandeira) : null,
      ]);
      saida.set(j.id, { foto, raca, bandeira });
    }),
  );
  if (temParceiro(d)) saida.set(LOGO_PARCEIRO, { foto: await abrirImagem(`${BASE}/parceiros/onimaru-logo.webp`), raca: null });
  if (d.racaIconeTitulo) saida.set(ICONE_TITULO, { foto: null, raca: await abrirImagem(d.racaIconeTitulo) });
  return { imagens: saida, fotosOk };
}

/** Esperas entre as novas tentativas de baixar as fotos (ms). */
const NOVAS_TENTATIVAS_FOTOS = [3000, 10000, 30000];

/** Avatar redondo: a foto cobrindo o círculo; sem ela, o ícone da raça (SC2) ou o "?" num círculo escuro. */
function avatar(
  ctx: CanvasRenderingContext2D,
  foto: HTMLImageElement | null,
  raca: HTMLImageElement | null,
  x: number,
  cy: number,
  tam: number,
  fonte: string,
  anel: string | null = null,
) {
  const r = tam / 2;
  const cx = x + r;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (foto) {
    ctx.clip();
    const lado = Math.min(foto.naturalWidth, foto.naturalHeight);
    ctx.drawImage(foto, (foto.naturalWidth - lado) / 2, (foto.naturalHeight - lado) / 2, lado, lado, x, cy - r, tam, tam);
  } else {
    ctx.fillStyle = "#16251d";
    ctx.fill();
    ctx.lineWidth = Math.max(1, tam * 0.05);
    ctx.strokeStyle = "#2b3d33";
    ctx.stroke();
    if (raca) {
      const t = tam * 0.74;
      ctx.drawImage(raca, cx - t / 2, cy - t / 2, t, t);
    } else {
      ctx.fillStyle = "#9fb0a6";
      ctx.font = `700 ${Math.round(tam * 0.6)}px ${fonte}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("?", cx, cy + tam * 0.04);
    }
  }
  ctx.restore();
  if (anel) {
    // Aro em volta da foto (feed: ouro/prata/bronze no top 3, discreto nos demais).
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = tam * 0.08;
    ctx.strokeStyle = anel;
    ctx.stroke();
  }
}

/** Pílula "OFFRACE" (amarela, texto escuro) de quem entra no top da raça pela raça secundária. */
function pilulaOffrace(ctx: CanvasRenderingContext2D, x: number, cy: number, plate: number, f: { titulo: string; texto: string }) {
  const h = Math.round(plate * 0.52);
  ctx.save();
  ctx.font = `800 ${Math.round(h * 0.6)}px ${f.titulo}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const texto = "OFFRACE";
  const padX = h * 0.42;
  retangulo(ctx, x, cy - h / 2, ctx.measureText(texto).width + padX * 2, h, h / 2);
  ctx.fillStyle = "#ffd60a";
  ctx.fill();
  ctx.fillStyle = "#14100a";
  ctx.fillText(texto, x + padX, cy + 1);
  ctx.restore();
}

/**
 * Bandeira 4:3 com acabamento: sombra leve, cantos arredondados, brilho sutil em cima e contorno fino
 * (claro por fora, escuro por dentro), para bandeiras claras (Japão, Áustria) e escuras não sumirem no fundo.
 */
function desenharBandeira(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const r = Math.max(2, h * 0.16);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = h * 0.25;
  ctx.shadowOffsetY = h * 0.06;
  retangulo(ctx, x, y, w, h, r);
  ctx.fillStyle = "#1a1a1a";
  ctx.fill();
  ctx.restore();
  ctx.save();
  retangulo(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, x, y, w, h);
  const brilho = ctx.createLinearGradient(0, y, 0, y + h);
  brilho.addColorStop(0, "rgba(255,255,255,0.18)");
  brilho.addColorStop(0.5, "rgba(255,255,255,0)");
  brilho.addColorStop(1, "rgba(0,0,0,0.12)");
  ctx.fillStyle = brilho;
  ctx.fillRect(x, y, w, h);
  retangulo(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, r - 0.75);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.stroke();
  ctx.restore();
  retangulo(ctx, x, y, w, h, r);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255,255,255,0.30)";
  ctx.stroke();
}

/** No lugar da bandeira de quem não informa o país: um globo neutro, do mesmo tamanho. */
function desenharSemPais(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const r = h * 0.33;
  ctx.save();
  retangulo(ctx, x, y, w, h, Math.max(2, h * 0.16));
  ctx.fillStyle = "#33443b";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255,255,255,0.30)";
  ctx.stroke();
  ctx.strokeStyle = "#dfe9e3";
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.moveTo(cx + r * 0.45, cy);
  ctx.ellipse(cx, cy, r * 0.45, r, 0, 0, Math.PI * 2);
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.stroke();
  ctx.restore();
}

function retangulo(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const CORES_PODIO = ["#f5c542", "#c9d3db", "#d08a52"];
type Fontes = { titulo: string; texto: string };

/**
 * Fundo padrão dos cartões (malha de hexágonos na cor do jogo), desenhado direto em cada quadro.
 * Antes ele ia para um canvas guardado e era copiado; no celular o navegador descarta esse canvas fora da tela
 * (falta de memória, troca de aplicativo) sem avisar, e a animação ficava sem fundo, transparente.
 */
function pintarFundo(ctx: CanvasRenderingContext2D, d: DadosAnimacao, W: number, H: number) {
  pintarHexagonos(ctx, d.cor, W, H);
  ctx.fillStyle = d.cor;
  ctx.fillRect(0, 0, W, 12);
}

/** Mistura duas cores #rrggbb (p = peso da segunda). */
function misturar(a: string, b: string, p: number) {
  const n = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(n(a, i) * (1 - p) + n(b, i) * p).toString(16).padStart(2, "0")).join("");
}

/** Luminância relativa de uma cor #rrggbb (WCAG). */
function luminancia(cor: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(cor.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contraste mínimo da cor do jogo quando ela vira texto sobre o fundo escuro. */
const CONTRASTE_TEXTO = 7;
const coresTexto = new Map<string, string>();
/** A cor do jogo clareada só o necessário para ler igual em todos os jogos (o AoM já passa e não muda). */
function corComoTexto(cor: string) {
  let saida = coresTexto.get(cor);
  if (!saida) {
    saida = cor;
    for (let p = 0.02; p < 1 && (luminancia(saida) + 0.05) / (luminancia(FUNDO_BASE) + 0.05) < CONTRASTE_TEXTO; p += 0.02) saida = misturar(cor, "#ffffff", p);
    coresTexto.set(cor, saida);
  }
  return saida;
}

/** Capa de abertura: ícone do jogo, TOP 15 e o período (no feed quadrado, tudo mais junto para caber em 1080 px). */
function pintarCapa(ctx: CanvasRenderingContext2D, d: DadosAnimacao, W: number, H: number, f: Fontes, icone: HTMLImageElement | null, shorts = false) {
  const quadrada = H <= W;
  // Stories: posições a partir do meio da tela. Feed: a mesma ordem, encolhida e subida.
  // Shorts: encolhida e centrada na zona segura (fora dos botões da direita, das abas e da legenda).
  const e = quadrada ? 0.74 : shorts ? 0.8 : 1;
  const meio = quadrada ? H / 2 + 40 : shorts ? (SHORTS_ZONA.topo + H - SHORTS_ZONA.base) / 2 - 10 : H / 2;
  const y = (dy: number) => meio + dy * e;
  ctx.save();
  if (shorts) ctx.translate((SHORTS_ZONA.esq - SHORTS_ZONA.dir) / 2, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  // O mesmo selo do cabeçalho: todos os jogos com o mesmo tamanho e recorte.
  const ladoSelo = 290 * e;
  if (icone) pintarSelo(ctx, d, icone, W / 2 - ladoSelo / 2, y(quadrada ? -505 : -545), ladoSelo);
  ctx.fillStyle = "#ffd60a";
  ctx.font = `800 ${Math.round(64 * e)}px ${f.titulo}`;
  ctx.fillText(d.nome.toUpperCase(), W / 2, y(-140));
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(250 * e)}px ${f.titulo}`;
  ctx.fillText("TOP 15", W / 2, y(95));
  ctx.fillStyle = corComoTexto(d.cor);
  ctx.font = `800 ${Math.round(140 * e)}px ${f.titulo}`;
  ctx.fillText(d.rotuloPeriodo.toUpperCase(), W / 2, y(240));
  // Top BR (português): bandeira do Brasil logo abaixo de "DO DIA"; o resto da capa desce junto.
  const br = d.idioma !== "en";
  const desce = br ? 120 : 0;
  if (br) {
    const wb = 130 * e;
    pintarBandeiraBR(ctx, W / 2 - wb / 2, y(280), wb);
  }
  // Linha extra: qual é o ranking. WORLD RANKING no internacional; RANKING BR no top BR, com a raça ou o nível da
  // W3Champions quando houver (raça e nível juntos não deixam lugar para o RANKING BR: fica a bandeira).
  const ranking = textos(d).ranking;
  const extra = !br ? ranking : d.nivel ? `${d.raca ?? ranking} · Nível W3C` : d.raca ? `${d.raca} · ${ranking}` : ranking;
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(72 * e)}px ${f.titulo}`;
  ctx.fillText(extra.toUpperCase(), W / 2, y(330 + desce));
  ctx.fillStyle = "rgba(232,240,234,0.75)";
  ctx.font = `500 ${Math.round(38 * (quadrada ? 0.84 : 1))}px ${f.texto}`;
  const q0 = d.quadros[0].em;
  const q1 = d.quadros[d.quadros.length - 1].em;
  ctx.fillText(`${q0 === q1 ? dataCurta(q1, d) : `${dataCurta(q0, d)} ${textos(d).a} ${dataCurta(q1, d)}`}${fuso(d)}`, W / 2, y(410 + desce));
  ctx.textAlign = "left";
  ctx.restore();
}

/** Ícone do jogo dentro de um selo quadrado na cor do jogo (o mesmo selo dos PNGs). */
function pintarSelo(ctx: CanvasRenderingContext2D, d: DadosAnimacao, icone: HTMLImageElement | null, x: number, y: number, tam: number) {
  const g = ctx.createLinearGradient(x, y, x + tam, y + tam);
  g.addColorStop(0, misturar(d.cor, "#ffffff", 0.18));
  g.addColorStop(1, d.cor);
  retangulo(ctx, x, y, tam, tam, tam * 0.22);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, tam * 0.03);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.stroke();
  if (icone) {
    const m = tam * 0.78;
    ctx.drawImage(icone, x + (tam - m) / 2, y + (tam - m) / 2, m, m);
  }
}

/** Logo da marca (três chevrons com metal e sombra), desenhado com os mesmos traços dos PNGs. */
function pintarLogo(ctx: CanvasRenderingContext2D, x: number, y: number, tam: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(tam / 48, tam / 48);
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = LOGO_SOMBRA.cor;
  for (const c of LOGO_CHEVRONS) {
    ctx.save();
    ctx.translate(LOGO_SOMBRA.dx, LOGO_SOMBRA.dy);
    ctx.stroke(new Path2D(c.d));
    ctx.restore();
  }
  for (const c of LOGO_CHEVRONS) {
    const g = ctx.createLinearGradient(0, 0, 0, 48);
    g.addColorStop(0, c.claro);
    g.addColorStop(1, c.escuro);
    ctx.strokeStyle = g;
    ctx.stroke(new Path2D(c.d));
  }
  ctx.restore();
}

/** Assinatura do rodapé: "TOP BR BY FORKXX" em todos os vídeos, menos no internacional de AoE2. */
const temParceiro = (d: DadosAnimacao) => d.idioma === "en" && d.jogoId === "aoe2";
const assinaturaRodape = (d: DadosAnimacao) => (temParceiro(d) ? "BY FORKXX & ONIMARU" : "TOP BR BY FORKXX");

/**
 * Rodapé único (igual ao dos PNGs): logo e TOP BR BY FORKXX à esquerda; fonte e dia/hora da coleta à direita.
 * No internacional de AoE2 a assinatura é "BY FORKXX & ONIMARU", com o emblema da Onimaru no lugar do logo (parceria pedida por Max).
 * `yBase` é a linha de base do texto; no stories o rodapé inteiro fica acima da zona segura.
 */
function pintarRodape(ctx: CanvasRenderingContext2D, d: DadosAnimacao, W: number, margem: number, yBase: number, story: boolean, f: Fontes, imagens: Imagens, margemDir = margem, empilhado = false) {
  // Shorts (empilhado): a fonte e a data descem para uma linha própria, abaixo da assinatura, porque a largura
  // útil (sem a coluna de botões da direita) não comporta as duas lado a lado.
  const yData = yBase;
  if (empilhado) yBase -= 40;
  const k = story ? 1.25 : 1;
  ctx.save();
  // No internacional de AoE2 a logo da Onimaru entra no lugar do logo do Top BR.
  const emblema = temParceiro(d) ? imagens.get(LOGO_PARCEIRO)?.foto : null;
  ctx.fillStyle = "rgba(255,255,255,0.22)";
  // A logo da Onimaru é vertical: no stories/Shorts a linha do rodapé sobe um pouco para ela caber inteira
  // (no feed não há folga acima, então a logo desce mais perto da borda de baixo).
  ctx.fillRect(margem, yBase - (emblema && story ? 62 : 52) * k, W - margem - margemDir, 2);
  let xTexto: number;
  if (emblema) {
    // Logo inteira (vertical, com a palavra ONIMARU): ocupa toda a altura do rodapé.
    const h = story ? 78 * k : 70;
    const w = (h * emblema.naturalWidth) / emblema.naturalHeight;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(emblema, margem, yBase - h + (story ? 20 * k : 16), w, h);
    xTexto = margem + w + 12 * k;
  } else {
    const logo = 36 * k;
    pintarLogo(ctx, margem, yBase - logo + 6 * k, logo);
    xTexto = margem + logo + 12 * k;
  }
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.round(32 * k)}px ${f.titulo}`;
  ctx.fillText(assinaturaRodape(d), xTexto, yBase);
  ctx.textAlign = empilhado ? "left" : "right";
  ctx.fillStyle = "rgba(232,240,234,0.8)";
  ctx.font = `500 ${Math.round(22 * Math.min(k, 1.1))}px ${f.texto}`;
  const fonte = `${textos(d).dados}: ${d.fonte} · ${dataCurta(d.quadros[d.quadros.length - 1].em, d)}${fuso(d)}`;
  if (empilhado) ctx.fillText(fonte, xTexto, yData);
  else ctx.fillText(fonte, W - margem, yBase);
  ctx.restore();
}

/**
 * Título "Top 15 do dia" com a bandeira do Brasil no fim ("World Top 15 of the day" no internacional; na animação por raça, "Top 15 do dia · Orc" com o ícone da raça no fim da linha),
 * o mesmo nome do modelo no Estúdio. Nomes longos ("Morto-vivo", "Elfo Noturno") diminuem a fonte para
 * caber em `maxLargura` sem quebrar. Nos verticais a raça vai na linha amarela (`racaNoTitulo` = false) e o título
 * fica do mesmo tamanho em todas as raças.
 */
function pintarTitulo(ctx: CanvasRenderingContext2D, d: DadosAnimacao, imagens: Imagens, x: number, y: number, tam: number, maxLargura: number, f: Fontes, racaNoTitulo: boolean) {
  const titulo = d.idioma === "en" ? `World Top 15 ${d.rotuloPeriodo}` : `Top 15 ${d.rotuloPeriodo}${d.raca && racaNoTitulo ? ` · ${d.raca}` : ""}`;
  const iconeTitulo = d.raca ? (imagens.get(ICONE_TITULO)?.raca ?? null) : null;
  const ladoIcone = Math.round(tam * 0.78);
  // Top BR (português): bandeira do Brasil no fim do título (depois do ícone da raça, quando houver).
  const br = d.idioma !== "en";
  const wBandeira = Math.round(tam * 0.72);
  const max = maxLargura - (iconeTitulo ? ladoIcone + 24 : 0) - (br ? wBandeira + 24 : 0);
  ctx.font = `800 ${tam}px ${f.titulo}`;
  const largura = ctx.measureText(titulo).width;
  const fonte = largura > max ? Math.floor((tam * max) / largura) : tam;
  ctx.font = `800 ${fonte}px ${f.titulo}`;
  ctx.fillText(titulo, x, y);
  let xFim = x + Math.min(largura * (fonte / tam), max);
  if (iconeTitulo) {
    ctx.drawImage(iconeTitulo, xFim + 22, y - fonte * 0.36 - ladoIcone / 2, ladoIcone, ladoIcone);
    xFim += 22 + ladoIcone;
  }
  if (br) {
    const wb = Math.min(wBandeira, Math.round(fonte * 0.72));
    pintarBandeiraBR(ctx, xFim + 22, y - fonte * 0.36 - (wb * 0.7) / 2, wb);
  }
}

/** Pílula colorida da variação (▲ verde, ▼ vermelho, NOVO azul), alinhada pela direita. */
function pilula(ctx: CanvasRenderingContext2D, texto: string, xDir: number, cy: number, h: number, cor: string, fonte: string) {
  ctx.font = fonte;
  const numero = texto.replace(/^[▲▼] /, "");
  const lado = numero === texto ? 0 : h * 0.4;
  const vao = lado * 0.5;
  const wTexto = lado + vao + ctx.measureText(numero).width;
  const w = wTexto + h * 0.8;
  const x = xDir - w / 2 - wTexto / 2;
  retangulo(ctx, xDir - w, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = cor + "33";
  ctx.fill();
  ctx.fillStyle = cor;
  ctx.textAlign = "center";
  // ▲ e ▼ não existem na Barlow: desenhados como triângulo (igual aos cartões), para não depender da letra do aparelho.
  const seta = texto.startsWith("▲ ") ? 1 : texto.startsWith("▼ ") ? -1 : 0;
  if (!seta) {
    ctx.fillText(texto, xDir - w / 2, cy + 1);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x, cy + (seta * lado) / 2);
  ctx.lineTo(x + lado, cy + (seta * lado) / 2);
  ctx.lineTo(x + lado / 2, cy - (seta * lado) / 2);
  ctx.closePath();
  ctx.fill();
  ctx.textAlign = "left";
  ctx.fillText(numero, x + lado + vao, cy + 1);
}

/**
 * Linha do tempo do topo (no lugar de "29/11 ÀS 17:30"): a data da coleta atual em cima e uma barra que enche
 * durante a animação, com um entalhe por coleta (na posição real no tempo) e uma etiqueta amarela com a hora
 * da coleta atual seguindo a ponta. No fim, a etiqueta vira "AGORA". `s` é a escala (1 no feed).
 */
function pintarLinhaTempo(
  ctx: CanvasRenderingContext2D,
  d: DadosAnimacao,
  o: { xDir: number; largura: number; yTopo: number; s: number; sigla: boolean; etiquetaMaior: boolean; progresso: number; atual: number; fim: boolean },
  f: Fontes,
) {
  const { xDir, largura, yTopo, s } = o;
  const xEsq = xDir - largura;
  const yTexto = yTopo + 30 * s;
  ctx.textBaseline = "alphabetic";
  if (o.sigla) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffd60a";
    ctx.font = `800 ${Math.round(32 * s)}px ${f.titulo}`;
    ctx.fillText(d.sigla.toUpperCase(), xEsq, yTexto);
  }
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 ${Math.round(30 * s)}px ${f.titulo}`;
  ctx.fillText(diaCurto(d.quadros[o.atual].em, d), xDir, yTexto);
  // Barra
  const x0 = xEsq + 12 * s;
  const x1 = xDir - 12 * s;
  const yBarra = yTopo + 58 * s;
  const h = 14 * s;
  const xPonta = x0 + (x1 - x0) * o.progresso;
  retangulo(ctx, x0, yBarra - h / 2, x1 - x0, h, h / 2);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fill();
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, d.cor);
  g.addColorStop(1, "#ffd60a");
  retangulo(ctx, x0, yBarra - h / 2, Math.max(h, xPonta - x0), h, h / 2);
  ctx.fillStyle = g;
  ctx.fill();
  // Entalhes das coletas, na posição real no tempo (mostra os intervalos desiguais entre elas).
  const ms = d.quadros.map((q) => new Date(q.em).getTime());
  const vao = Math.max(1, ms[ms.length - 1] - ms[0]);
  ctx.fillStyle = "rgba(11,18,14,0.75)";
  for (const m of ms.slice(1, -1)) ctx.fillRect(x0 + ((m - ms[0]) / vao) * (x1 - x0) - 1.5 * s, yBarra - h / 2, 3 * s, h);
  // Etiqueta com a hora da coleta atual
  const rotulo = o.fim ? textos(d).agora : horaCurta(d.quadros[o.atual].em, d);
  // Nos verticais a etiqueta é maior (24 px) e encosta mais na barra, para não descer sobre os rótulos das colunas.
  ctx.font = `800 ${o.etiquetaMaior ? 24 : Math.round(20 * s)}px ${f.titulo}`;
  const wp = ctx.measureText(rotulo).width + 18 * s;
  const hp = o.etiquetaMaior ? 28 : 28 * s;
  const xp = Math.max(x0, Math.min(x1 - wp, xPonta - wp / 2));
  const yp = yBarra + (o.etiquetaMaior ? 10 : 14 * s);
  retangulo(ctx, xp, yp, wp, hp, hp / 2);
  ctx.fillStyle = "#ffd60a";
  ctx.fill();
  ctx.fillStyle = "#0b120e";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(rotulo, xp + wp / 2, yp + hp / 2 + 1);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
}

/**
 * Barra de nível da W3Champions (WC3 internacional), como na página de rankings deles: o nível é a parte inteira
 * dos pontos de ranking e a barra dourada enche com a parte fracionária (63,7 = nível 63, barra em 70%).
 */
function barraNivel(ctx: CanvasRenderingContext2D, pontos: number, x: number, cy: number, w: number, h: number, f: Fontes) {
  const nivel = Math.floor(pontos);
  const fracao = Math.max(0, Math.min(1, pontos - nivel));
  const y = cy - h / 2;
  const r = h * 0.18;
  ctx.save();
  retangulo(ctx, x, y, w, h, r);
  ctx.fillStyle = "#0a0a08";
  ctx.fill();
  if (fracao > 0) {
    ctx.save();
    retangulo(ctx, x, y, w, h, r);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, "#2a2208");
    g.addColorStop(0.45, "#f2c230");
    g.addColorStop(0.55, "#f2c230");
    g.addColorStop(1, "#2a2208");
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w * fracao, h);
    ctx.restore();
  }
  retangulo(ctx, x, y, w, h, r);
  ctx.lineWidth = Math.max(1.5, h * 0.05);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.stroke();
  ctx.font = `800 ${Math.round(h * 0.82)}px ${f.titulo}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(3, h * 0.14);
  ctx.strokeStyle = "#000000";
  ctx.strokeText(String(nivel), x + w / 2, cy + 1);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(String(nivel), x + w / 2, cy + 1);
  ctx.restore();
}

function desenhar(ctx: CanvasRenderingContext2D, d: DadosAnimacao, formato: Formato, t: number, f: Fontes, imagens: Imagens) {
  const { largura: W, altura: H } = FORMATOS[formato];
  const story = vertical(formato);
  const shorts = formato === "shorts";
  const op = VISUAL[formato];
  const { intro: INTRO, saidaTabela: SAIDA_TABELA, entradaEncerramento: ENTRADA_ENCERRAMENTO } = RITMO[formato];
  const icone = imagens.get(ICONE_JOGO)?.foto ?? null;
  const marcos = tempos(d, formato);
  const tLista = inicioLista(formato);
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  pintarFundo(ctx, d, W, H);
  // Capa de abertura: parada até tLista e some enquanto a lista entra.
  if (op.capa && t < tLista) {
    pintarCapa(ctx, d, W, H, f, icone, shorts);
    ctx.restore();
    return;
  }
  // Margens: 60 px dos dois lados no feed e no stories; no Shorts, a zona segura das redes (direita bem maior).
  const margem = shorts ? SHORTS_ZONA.esq : 60;
  const margemDir = shorts ? SHORTS_ZONA.dir : 60;
  const zonaTopo = shorts ? SHORTS_ZONA.topo : STORIES_TOPO;
  const zonaBase = shorts ? SHORTS_ZONA.base : STORIES_BASE;
  const p = progresso(d, t, formato);
  const k = Math.round(p);
  const fim = t >= marcos.fimLista;
  const q0 = d.quadros[0];
  // Barra da linha do tempo: vazia quando a lista entra, cheia quando chega à última coleta.
  const progressoLista = Math.max(0, Math.min(1, (t - tLista - INTRO) / Math.max(0.01, marcos.fimLista - tLista - INTRO)));
  const linhaTempo = { progresso: progressoLista, atual: k, fim };
  // Saída da tabela: cabeçalho, números e rodapé apagam juntos; as linhas saem em cascata para a esquerda.
  const saindo = Math.max(0, Math.min(1, (t - marcos.saida) / SAIDA_TABELA));
  ctx.globalAlpha = 1 - saindo;

  // Cabeçalho
  ctx.textBaseline = "alphabetic";
  let y0: number;
  if (op.cabecalhoCompacto) {
    // Feed: ícone do jogo e título grande à esquerda; jogo e data empilhados à direita (sobra altura para as linhas).
    const tamIcone = op.icone && icone ? 96 : 0;
    if (tamIcone) pintarSelo(ctx, d, icone, margem, 36, tamIcone);
    const xTitulo = margem + (tamIcone ? tamIcone + 20 : 0);
    ctx.fillStyle = "#ffffff";
    // O título divide a linha com o bloco do jogo e da data, à direita.
    pintarTitulo(ctx, d, imagens, xTitulo, 118, 92, W - margem - xTitulo - 250, f, true);
    pintarLinhaTempo(ctx, d, { xDir: W - margem, largura: 250, yTopo: 34, s: 1, sigla: true, etiquetaMaior: false, ...linhaTempo }, f);
    y0 = 150;
  } else {
    // Stories: tudo abaixo dos 250 px de cima (zona segura). Selo e título à esquerda, linha do tempo à direita.
    const topo = story ? zonaTopo + 36 : 70;
    const tamIcone = op.icone && icone ? (story ? 104 : 150) : 0;
    const xTexto = margem + (tamIcone ? tamIcone + 24 : 0);
    if (tamIcone) {
      if (story) pintarSelo(ctx, d, icone, margem, zonaTopo, tamIcone);
      else ctx.drawImage(icone!, margem, topo - 48, tamIcone, tamIcone);
    }
    ctx.fillStyle = "#ffd60a";
    ctx.font = `800 ${story ? 34 : 30}px ${f.titulo}`;
    ctx.fillText(story ? `${d.nome} · ${d.raca ? `${d.raca} BR` : textos(d).ranking}`.toUpperCase() : d.sigla.toUpperCase(), xTexto, topo);
    ctx.fillStyle = "#ffffff";
    // Shorts: a linha do tempo desce para a linha do subtítulo, e o título usa a largura toda até a margem direita.
    pintarTitulo(ctx, d, imagens, xTexto, topo + (story ? 62 : 70), story ? 80 : 72, W - margemDir - xTexto - (story && !shorts ? 330 : 0), f, !story);
    ctx.fillStyle = "rgba(232,240,234,0.75)";
    ctx.font = `500 ${story ? 28 : 26}px ${f.texto}`;
    const tx = textos(d);
    const qFim = d.quadros[d.quadros.length - 1].em;
    // No Shorts o nome do jogo sai do subtítulo (já está na linha amarela) para sobrar lugar à linha do tempo.
    const nomeSub = shorts ? "" : `${d.nome} · `;
    const periodo = `${q0.em === qFim ? `${nomeSub}${dataCurta(qFim, d)}` : `${nomeSub}${shorts ? tx.de.charAt(0).toUpperCase() + tx.de.slice(1) : tx.de} ${dataCurta(q0.em, d)} ${tx.a} ${dataCurta(qFim, d)}`}${fuso(d)}`;
    // Com o ícone, o subtítulo desce para a largura toda (não cabe ao lado dele).
    ctx.fillText(periodo, tamIcone ? margem : xTexto, story ? zonaTopo + 146 : topo + 112 + (tamIcone ? 40 : 0));
    // O nome do jogo já vai na linha amarela, então a linha do tempo leva só a data.
    if (shorts) pintarLinhaTempo(ctx, d, { xDir: W - margemDir, largura: 260, yTopo: zonaTopo + 104, s: 0.9, sigla: false, etiquetaMaior: true, ...linhaTempo }, f);
    else if (story) pintarLinhaTempo(ctx, d, { xDir: W - margem, largura: 300, yTopo: STORIES_TOPO, s: 1.0, sigla: false, etiquetaMaior: true, ...linhaTempo }, f);
    y0 = story ? zonaTopo + (shorts ? 208 : 176) : 215;
  }

  const colPos = margem + (story ? 70 : 54);
  const xPlaca = colPos;
  const wPlaca = W - margemDir - xPlaca;
  // Colunas da direita: ELO, variação de ELO desde a coleta anterior e variação de posição no período.
  // No Shorts a placa é mais estreita, então as colunas ficam um pouco mais juntas.
  const recuoElo = shorts ? 300 : story ? 330 : op.colunas ? 260 : 250;
  const xElo = xPlaca + wPlaca - recuoElo;
  const xVarElo = xPlaca + wPlaca - (shorts ? 150 : story ? 160 : 140);
  /** Largura da barra de nível da W3Champions (WC3 internacional). */
  const larguraNivel = story ? 150 : 128;
  // Rótulos das colunas (no stories só os da direita, para dizer o que é cada número)
  if (op.colunas || story) {
    ctx.font = `700 ${story ? 26 : 20}px ${f.texto}`;
    ctx.fillStyle = "rgba(232,240,234,0.5)";
    if (op.colunas) {
      ctx.fillText("#", margem + 10, y0 + 14);
      ctx.fillText(textos(d).jogador, xPlaca + 22, y0 + 14);
    }
    ctx.textAlign = "right";
    // Nível (WC3 internacional): o rótulo fica no meio da barra.
    if (d.nivel) {
      ctx.textAlign = "center";
      ctx.fillText(d.rating.toUpperCase(), xElo - larguraNivel / 2, y0 + 14);
      ctx.textAlign = "right";
    } else ctx.fillText(d.rating.toUpperCase(), xElo, y0 + 14);
    ctx.fillText(`±${d.rating.toUpperCase()}`, xVarElo, y0 + 14);
    ctx.fillText(textos(d).posicao, xPlaca + wPlaca - 22, y0 + 14);
    ctx.textAlign = "left";
    y0 += story ? 30 : 26;
  }

  // Lista: no feed o top 3 ganha linhas 45% mais altas.
  const yFim = story ? H - zonaBase - (shorts ? 140 : 80) : H - (op.cabecalhoCompacto ? 75 : 85);
  const pesos = Array.from({ length: TOP }, (_, i) => (op.podio && i < 3 ? 1.45 : 1));
  const unidade = (yFim - y0) / pesos.reduce((a, b) => a + b, 0);
  const pesoEm = (i: number) => pesos[Math.max(0, Math.min(TOP - 1, i))];
  /** y do topo de uma posição (fracionária durante a troca) e a altura da linha ali. */
  const yDe = (pos: number) => {
    const i = Math.floor(pos - 1);
    let y = y0;
    for (let n = 0; n < Math.min(i, TOP); n++) y += pesos[n] * unidade;
    if (i >= TOP) y += (i - TOP) * unidade;
    return y + (pos - 1 - i) * pesoEm(i) * unidade;
  };
  const alturaEm = (pos: number) => {
    const i = Math.floor(pos - 1);
    const fr = pos - 1 - i;
    return (pesoEm(i) * (1 - fr) + pesoEm(i + 1) * fr) * unidade;
  };
  const i0 = Math.floor(p);
  const i1 = Math.min(d.quadros.length - 1, i0 + 1);
  const frac = p - i0;
  const qa = d.quadros[i0];
  const qb = d.quadros[i1];

  // Números fixos das posições
  for (let i = 0; i < TOP; i++) {
    const plate = pesos[i] * unidade * 0.82;
    const y = yDe(i + 1) + plate / 2;
    ctx.fillStyle = i < 3 ? CORES_PODIO[i] : "rgba(232,240,234,0.55)";
    ctx.font = `800 ${Math.round(unidade * 0.82 * (op.fontesMaiores ? 0.7 : 0.62) * (pesos[i] > 1 ? 1.3 : 1))}px ${f.titulo}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), colPos - 12, y + 2);
  }
  ctx.textAlign = "left";

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y0 - 4, W, yFim - y0 + 4);
  ctx.clip();
  const linhas = d.jogadores
    .map((j) => {
      const a = qa.pos[j.id];
      const b = qb.pos[j.id];
      const pa = a ? Math.min(a[0], TOP + 1.5) : TOP + 1.5;
      const pb = b ? Math.min(b[0], TOP + 1.5) : TOP + 1.5;
      const pos = pa + (pb - pa) * frac;
      const ea = a?.[1] ?? b?.[1] ?? 0;
      const eb = b?.[1] ?? ea;
      // VAR. é o saldo acumulado no vídeo: na troca anima do saldo anterior ao novo (ex.: +10 → −5), com o
      // mesmo easing do ELO, e no último quadro (e na pausa final) fica no saldo final. Sem valor conta como 0.
      const dA = qa.delta?.[j.id];
      const dB = i1 !== i0 ? qb.delta?.[j.id] : dA;
      const delta = dA === undefined && dB === undefined ? undefined : (dA ?? 0) + ((dB ?? 0) - (dA ?? 0)) * frac;
      const valor = ea + (eb - ea) * frac;
      return { j, pos, elo: d.nivel ? valor : Math.round(valor), real: frac < 0.5 ? a?.[0] : b?.[0], delta };
    })
    .filter((l) => l.pos < TOP + 1.4)
    .sort((x, y) => y.pos - x.pos);
  const colunaRaca = d.jogadores.some((j) => j.racaIcone && !j.racaNoAvatar);
  for (const l of linhas) {
    const y = yDe(l.pos);
    const plate = alturaEm(l.pos) * 0.82;
    const posR = Math.round(l.pos);
    const medalha = op.podio && posR <= 3 ? CORES_PODIO[posR - 1] : null;
    // Altura de referência das letras (no top 3 do feed, 30% maior).
    const base = unidade * 0.82 * (medalha ? 1.3 : 1);
    let alfa = Math.max(0, Math.min(1, TOP + 1 - l.pos));
    let desloc = 0;
    if (op.cascata && t < tLista + INTRO) {
      // Entrada em cascata: cada linha desliza da direita um pouco depois da de cima.
      const a = Math.max(0, Math.min(1, (t - tLista - (posR - 1) * 0.055) / 0.35));
      alfa *= a;
      desloc = (1 - suave(a)) * 140;
    }
    if (t > marcos.saida) {
      // Saída em cascata, de cima para baixo, no mesmo tempo do resto da tabela.
      const passo = (SAIDA_TABELA - 0.3) / (TOP - 1);
      const a = Math.max(0, Math.min(1, (t - marcos.saida - (posR - 1) * passo) / 0.3));
      alfa *= 1 - a;
      desloc -= suave(a) * 140;
    }
    if (alfa <= 0) continue;
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.translate(desloc, 0);
    retangulo(ctx, xPlaca, y, wPlaca, plate, plate * 0.22);
    ctx.fillStyle = op.colunas ? (posR % 2 ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.045)") : "rgba(255,255,255,0.08)";
    ctx.fill();
    if (medalha) {
      const g = ctx.createLinearGradient(xPlaca, 0, xPlaca + wPlaca, 0);
      g.addColorStop(0, medalha + "55");
      g.addColorStop(1, medalha + "08");
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = medalha + "aa";
      ctx.stroke();
    }
    ctx.fillStyle = medalha ?? d.cor;
    retangulo(ctx, xPlaca, y, 8, plate, 4);
    ctx.fill();
    const cy = y + plate / 2 + 2;
    const xAvatar = xPlaca + (op.fotosGrandes ? 16 : 22);
    const tamAvatar = plate * (op.fotosGrandes ? 0.9 : 0.76);
    const img = imagens.get(l.j.id);
    const foto = img?.foto ?? null;
    // A raça vai no avatar (SC2 sem foto) ou ao lado do nick (WC3, e SC2 com foto), como nos cartões.
    const racaNoAvatar = !foto && l.j.racaNoAvatar ? (img?.raca ?? null) : null;
    const racaAoLado = racaNoAvatar ? null : (img?.raca ?? null);
    const anel = op.fotosGrandes ? (medalha ?? (posR <= 3 ? CORES_PODIO[posR - 1] : "rgba(255,255,255,0.25)")) : null;
    avatar(ctx, foto, racaNoAvatar, xAvatar, y + plate / 2, tamAvatar, f.titulo, anel);
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    // Stories: nick de 36 px no mínimo (o equivalente a 13 px na tela do celular).
    ctx.font = `${op.fontesMaiores ? 800 : 700} ${Math.round(base * (op.fontesMaiores ? 0.64 : story ? 0.62 : 0.56))}px ${f.titulo}`;
    // Ordem: foto, ícone da raça (quando vai ao lado) e nick.
    const tamRaca = Math.min(plate, unidade * 0.82) * 0.72;
    const xRaca = xAvatar + tamAvatar + plate * 0.22;
    if (racaAoLado) ctx.drawImage(racaAoLado, xRaca, y + (plate - tamRaca) / 2, tamRaca, tamRaca);
    // No WC3 o espaço da raça fica reservado mesmo sem ícone (ex.: aleatório), para os nicks alinharem.
    const xNick = racaAoLado || colunaRaca ? xRaca + tamRaca + plate * 0.22 : xAvatar + tamAvatar + plate * 0.28;
    let nick = l.j.nick;
    // Internacional: bandeira do país (4:3) logo depois do nick, na altura das letras maiúsculas; sem desenho, a sigla.
    const refBandeira = Math.min(plate, unidade * 0.82);
    const hBandeira = Math.round(refBandeira * 0.54);
    const wBandeira = Math.round((hBandeira * 4) / 3);
    const temPais = d.idioma === "en" && !!l.j.pais;
    const maxNick = xElo - (d.nivel ? larguraNivel + 30 : 110) - xNick - (d.idioma === "en" ? wBandeira + refBandeira * 0.3 : 0);
    while (ctx.measureText(nick).width > maxNick && nick.length > 3) nick = nick.slice(0, -2) + "…";
    ctx.fillText(nick, xNick, cy);
    if (d.idioma === "en" && !l.j.pais) {
      desenharSemPais(ctx, xNick + ctx.measureText(nick).width + refBandeira * 0.25, cy - hBandeira / 2, wBandeira, hBandeira);
    }
    if (temPais) {
      const xB = xNick + ctx.measureText(nick).width + refBandeira * 0.25;
      const imgB = img?.bandeira ?? null;
      if (imgB) {
        desenharBandeira(ctx, imgB, xB, cy - hBandeira / 2, wBandeira, hBandeira);
      } else {
        const fonteNick = ctx.font;
        ctx.font = `700 ${Math.round(hBandeira * 0.8)}px ${f.texto}`;
        const sigla = l.j.pais!.toUpperCase();
        const ws = ctx.measureText(sigla).width + hBandeira * 0.5;
        retangulo(ctx, xB, cy - hBandeira / 2, ws, hBandeira, hBandeira * 0.2);
        ctx.fillStyle = "#ffd60a";
        ctx.fill();
        ctx.fillStyle = "#0b120e";
        ctx.fillText(sigla, xB + hBandeira * 0.25, cy + 1);
        ctx.fillStyle = "#ffffff";
        ctx.font = fonteNick;
      }
    }
    // Por raça: quem entra pela raça secundária ganha a pílula OFFRACE.
    if (l.j.segundaRaca) {
      const ref = Math.min(plate, unidade * 0.82);
      pilulaOffrace(ctx, xNick + ctx.measureText(nick).width + ref * 0.25, y + plate / 2, ref, f);
    }
    // Variação em relação ao início do período
    const inicio = q0.pos[l.j.id]?.[0];
    const agora = l.real;
    let rotulo = "";
    let cor = "rgba(232,240,234,0.55)";
    if (agora && agora <= TOP && k > 0) {
      // Por raça, sem a posição na raça no início do período: traço, nada inventado.
      if (!d.variacaoComprovada || (!inicio && d.semPosicaoInicial?.includes(l.j.id))) rotulo = "–";
      else if (!inicio || inicio > TOP) {
        rotulo = textos(d).novo;
        cor = "#86a3ff";
      } else if (inicio !== agora) {
        rotulo = inicio > agora ? `▲ ${inicio - agora}` : `▼ ${agora - inicio}`;
        cor = inicio > agora ? COR_SOBE : COR_CAI;
      } else rotulo = "–";
    }
    ctx.textAlign = "right";
    // Stories: ELO e variação com 36 px no mínimo, como o nick.
    const tamElo = Math.round(base * (op.fontesMaiores ? 0.64 : 0.58));
    ctx.font = `${op.fontesMaiores ? 800 : 700} ${story ? Math.max(36, tamElo) : tamElo}px ${f.titulo}`;
    ctx.fillStyle = "#ffffff";
    if (d.nivel) barraNivel(ctx, l.elo, xElo - larguraNivel, cy, larguraNivel, Math.min(plate, unidade * 0.82) * 0.62, f);
    else ctx.fillText(String(l.elo), xElo, cy);
    // Saldo do ELO no vídeo: +24 verde, −18 vermelho, "–" sem mudança ou sem dado.
    // No nível da W3Champions, com uma casa decimal (+0.4); menos de 0.05 conta como sem mudança.
    const tamVar = Math.round(base * (op.fontesMaiores ? 0.6 : 0.52));
    ctx.font = `800 ${story ? Math.max(36, tamVar) : tamVar}px ${f.titulo}`;
    // Durante a contagem o valor é fracionário: arredonda como o ELO (inteiro, ou uma casa no nível).
    const absN = l.delta === undefined ? 0 : d.nivel ? Math.round(Math.abs(l.delta) * 10) / 10 : Math.round(Math.abs(l.delta));
    const dv = absN === 0 ? 0 : Math.sign(l.delta!);
    ctx.fillStyle = dv ? (dv > 0 ? COR_SOBE : COR_CAI) : "rgba(232,240,234,0.55)";
    const absV = d.nivel ? absN.toFixed(1) : String(absN);
    ctx.fillText(!dv ? "–" : dv > 0 ? `+${absV}` : `−${absV}`, xVarElo, cy);
    if (op.pilulas && rotulo && rotulo !== "–") {
      pilula(ctx, rotulo, xPlaca + wPlaca - 14, cy, plate * (story ? 0.76 : 0.66), cor, `800 ${Math.round(base * (story ? 0.62 : 0.5))}px ${f.titulo}`);
    } else {
      ctx.fillStyle = cor;
      ctx.fillText(rotulo, xPlaca + wPlaca - 22, cy);
    }
    ctx.restore();
  }
  ctx.restore();

  // Rodapé
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  pintarRodape(ctx, d, W, margem, story ? H - zonaBase - 10 : H - 30, story, f, imagens, margemDir, shorts);

  ctx.globalAlpha = 1;
  // Capa sumindo por cima da lista que entra
  if (op.capa && t < tLista + SAIDA_CAPA) {
    ctx.globalAlpha = 1 - (t - tLista) / SAIDA_CAPA;
    pintarFundo(ctx, d, W, H);
    pintarCapa(ctx, d, W, H, f, icone, shorts);
    ctx.globalAlpha = 1;
  }
  // Encerramento: a capa entra enquanto a tabela termina de sair e fica parada até o fim.
  if (op.loop && t > marcos.encerramento) {
    ctx.globalAlpha = Math.min(1, (t - marcos.encerramento) / ENTRADA_ENCERRAMENTO);
    pintarFundo(ctx, d, W, H);
    if (op.capa) pintarCapa(ctx, d, W, H, f, icone, shorts);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** MediaRecorder: o primeiro tipo aceito da lista (o WebM sai sempre por aqui; o MP4, só como reserva). */
function tipoGravador(lista: readonly string[]): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  return lista.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}
const MIMES_WEBM = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"] as const;
const MIMES_MP4 = ["video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4"] as const;

/** Perfis H.264 tentados no WebCodecs, do melhor para o mais compatível (todos cobrem 1080×1920 a 30 fps). */
const PERFIS_H264 = ["avc1.640028", "avc1.4D0028", "avc1.42E028", "avc1.42002A"];

function configH264(codec: string, w: number, h: number): VideoEncoderConfig {
  return { codec, width: w, height: h, bitrate: 8_000_000, framerate: FPS_VIDEO, avc: { format: "avc" } };
}

/** Perfis H.264 que o WebCodecs deste navegador diz aceitar no tamanho pedido (pode ser lista vazia). */
async function codecsH264(w: number, h: number): Promise<string[]> {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined") return [];
  const aceitos: string[] = [];
  for (const codec of PERFIS_H264) {
    try {
      const r = await VideoEncoder.isConfigSupported(configH264(codec, w, h));
      if (r.supported) aceitos.push(codec);
    } catch {
      // perfil recusado; tenta o próximo
    }
  }
  return aceitos;
}

/**
 * Codificador H.264 em WebAssembly (h264-mp4-encoder, MIT, em public/vendor): não depende dos codecs do navegador,
 * então gera MP4 até onde o WebCodecs falha (Firefox). É ~1,7 MB e só é baixado quando precisa.
 */
type CodificadorWasm = {
  width: number;
  height: number;
  frameRate: number;
  kbps: number;
  speed: number;
  groupOfPictures: number;
  outputFilename: string;
  initialize(): void;
  addFrameRgba(rgba: Uint8Array | Uint8ClampedArray): void;
  finalize(): void;
  delete(): void;
  FS: { readFile(nome: string): Uint8Array; unlink(nome: string): void };
};
type ModuloHme = { createH264MP4Encoder(): Promise<CodificadorWasm> };
let carregandoHme: Promise<ModuloHme> | null = null;
function carregarHme(): Promise<ModuloHme> {
  const w = window as unknown as { HME?: ModuloHme };
  if (w.HME) return Promise.resolve(w.HME);
  if (!carregandoHme) {
    carregandoHme = new Promise<ModuloHme>((resolve, reject) => {
      const s = document.createElement("script");
      s.src = `${BASE}/vendor/h264-mp4-encoder.web.js`;
      s.async = true;
      s.onload = () => (w.HME ? resolve(w.HME) : reject(new Error("h264-mp4-encoder carregou sem HME")));
      s.onerror = () => reject(new Error(`não foi possível baixar ${s.src}`));
      document.head.appendChild(s);
    }).catch((e) => {
      carregandoHme = null; // deixa tentar de novo no próximo clique
      throw e;
    });
  }
  return carregandoHme;
}
const temWasm = () => typeof WebAssembly === "object";

/** Texto curto de um erro para o console e para o "detalhe técnico" da tela. */
const descreverErro = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e));
const hexInicio = (b: Uint8Array, n = 12) => Array.from(b.subarray(0, n), (x) => x.toString(16).padStart(2, "0")).join(" ");

type ModoMp4 = "webcodecs" | "wasm" | "gravador" | null;

/** O codificador não entregou os parâmetros do H.264 (sem eles não dá para fechar o MP4). */
class SemConfigH264 extends Error {
  constructor(detalhe = "") {
    super(`codificador H.264 sem configuração do decodificador${detalhe ? ` (${detalhe})` : ""}`);
    this.name = "SemConfigH264";
  }
}

// Mensagens para quem usa o Estúdio: sem termos técnicos.
const AVISO_SEM_FONTES = "As letras do vídeo não carregaram, então ele não foi gerado. Confira a internet e toque de novo.";
const AVISO_SEM_MP4_WEBM =
  "Não deu para gerar o MP4 neste navegador, então baixamos o vídeo em WebM. O WebM abre no computador, mas não no WhatsApp nem no iPhone: para esses, abra o Estúdio no Chrome, Edge ou Safari.";
/** Motivo provável, em palavras simples, de cada tentativa de MP4 ter falhado. */
const MOTIVO_WEBCODECS =
  "O codificador de vídeo embutido no navegador diz aceitar MP4, mas não entregou um vídeo utilizável (comum no Firefox).";
const MOTIVO_WASM = "O codificador reserva do site não pôde ser baixado ou rodar (conexão instável, bloqueador ou pouca memória).";
const AVISO_SEM_MP4 =
  "Este navegador não conseguiu gerar o MP4. Baixe o WebM, ou abra o Estúdio no Chrome, Edge ou Safari para ter o MP4.";
const AVISO_SEM_VIDEO =
  "Este navegador não conseguiu gerar vídeo. Abra o Estúdio no Chrome, Edge ou Safari para ter o MP4.";

const espera = () => new Promise((r) => setTimeout(r, 0));

export function GeradorGif({ dados }: { dados: DadosAnimacao }) {
  const versao = useVersaoCartoes();
  const [formato, setFormato] = useState<Formato>("stories");
  const [status, setStatus] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const previa = useRef<HTMLCanvasElement>(null);
  // Fotos carregadas uma vez por animação (a prévia e as exportações esperam por elas).
  // Fotos e ícones: carregam de novo quando chegam dados novos (outro período ou jogo sem remontar o
  // gerador). Se o JSON das fotos falhar, a prévia sai com "?" e o gerador tenta de novo em segundo
  // plano algumas vezes; quando as fotos chegam, a prévia e as exportações passam a usá-las.
  const inicial = useMemo(
    () =>
      typeof window === "undefined" || dados.indisponivel
        ? Promise.resolve({ imagens: new Map() as Imagens, fotosOk: true })
        : carregarImagens(dados, versao ?? ""),
    // A versão só vale na primeira carga destes dados (ela muda junto com os dados).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dados],
  );
  const [recarga, setRecarga] = useState<{ dados: DadosAnimacao; imagens: Promise<Imagens> } | null>(null);
  const inicialImagens = useMemo(() => inicial.then((r) => r.imagens), [inicial]);
  const emCarga = recarga?.dados === dados ? recarga.imagens : inicialImagens;
  useEffect(() => {
    let vivo = true;
    (async () => {
      let { fotosOk } = await inicial;
      for (const ms of NOVAS_TENTATIVAS_FOTOS) {
        if (!vivo || fotosOk) return;
        await new Promise((ok) => setTimeout(ok, ms));
        if (!vivo) return;
        const r = await carregarImagens(dados, versao ?? "");
        fotosOk = r.fotosOk;
        if (vivo && fotosOk) setRecarga({ dados, imagens: Promise.resolve(r.imagens) });
      }
    })();
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicial]);
  // O estúdio só existe no navegador (depende da URL), então dá para checar o suporte a vídeo já aqui.
  const [webm] = useState(() => (typeof window === "undefined" ? null : tipoGravador(MIMES_WEBM)));
  const [mp4Gravador] = useState(() => (typeof window === "undefined" ? null : tipoGravador(MIMES_MP4)));
  // Suporte ao H.264 no WebCodecs: a checagem é assíncrona e depende do tamanho (feed ou stories).
  const [h264, setH264] = useState<{ formato: Formato; codecs: string[] } | null>(null);
  // Erros técnicos da última tentativa de MP4 (aparecem em "Detalhe técnico" e no console).
  const [detalhe, setDetalhe] = useState<string[]>([]);
  // O navegador disse que codifica H.264, mas a tentativa real falhou: não insiste nas próximas vezes.
  const [mp4Falhou, setMp4Falhou] = useState(false);
  // Último arquivo gerado, para o botão "Compartilhar" (WhatsApp, Instagram…) no celular.
  const [ultimo, setUltimo] = useState<File | null>(null);
  const { largura, altura } = FORMATOS[formato];
  const codecsAtuais = h264?.formato === formato ? h264.codecs : undefined;
  const [wasm] = useState(() => typeof window !== "undefined" && temWasm());
  const modoMp4: ModoMp4 =
    codecsAtuais?.length && !mp4Falhou ? "webcodecs" : wasm ? "wasm" : mp4Gravador ? "gravador" : null;
  const podeCompartilhar = (arq: File) => {
    try {
      return typeof navigator.canShare === "function" && navigator.canShare({ files: [arq] });
    } catch {
      return false;
    }
  };

  useEffect(() => {
    let vivo = true;
    const { largura: w, altura: h } = FORMATOS[formato];
    codecsH264(w, h).then((codecs) => vivo && setH264({ formato, codecs }));
    return () => {
      vivo = false;
    };
  }, [formato]);

  const entregar = (blob: Blob, nome: string) => {
    baixar(blob, nome);
    const arq = new File([blob], nome, { type: blob.type });
    setUltimo(podeCompartilhar(arq) ? arq : null);
  };
  const sufixoRaca = dados.raca
    ? `-${dados.raca
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}`
    : "";
  const nomeBase = `topbr-${dados.jogoId}-${dados.periodo}-animacao${dados.idioma === "en" ? (dados.jogoId === "wc3" ? (dados.nivel ? "-world-nivel" : "-world-mmr") : "-world") : dados.nivel ? "-nivel" : ""}${sufixoRaca}-${formato}`;

  // Prévia em loop, na resolução do vídeo (o CSS reduz): nítida no celular e nas telas de alta densidade.
  useEffect(() => {
    const canvas = previa.current;
    if (!canvas || dados.indisponivel) return;
    const ctx = canvas.getContext("2d")!;
    let quadro = 0;
    let vivo = true;
    const f = fontesVideo();
    const total = duracao(dados, formato);
    const inicio = performance.now();
    const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Sem as fontes, a prévia usa a reserva e troca sozinha quando elas chegarem; o vídeo só sai com elas.
    Promise.all([carregarFontesVideo().catch(() => undefined), emCarga]).then(([, imagens]) => {
      const passo = (agora: number) => {
        if (!vivo) return;
        // Mesma linha do tempo do MP4 (termina com a capa parada) e recomeça na capa do início.
        const t = reduzir ? total : ((agora - inicio) / 1000) % total;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        desenhar(ctx, dados, formato, Math.min(t, total), f, imagens);
        if (!reduzir) quadro = requestAnimationFrame(passo);
      };
      quadro = requestAnimationFrame(passo);
    });
    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
    };
  }, [dados, formato, emCarga]);

  /**
   * MP4 pelo WebCodecs: quadro a quadro, sem esperar o tempo real (costuma levar poucos segundos).
   * `formatoH264` "avc" é o normal (Chrome, Edge, Safari entregam o avcC em `decoderConfig`). Se o navegador não
   * entregar essa configuração (caso do Firefox), o avcC é montado aqui a partir do SPS/PPS dos quadros; em
   * "annexb" esses parâmetros vêm garantidos dentro de cada quadro-chave.
   */
  const gerarMp4WebCodecs = async (codec: string, formatoH264: "avc" | "annexb") => {
    const f = fontesVideo();
    const [, imagens] = await Promise.all([carregarFontesVideo(), emCarga]);
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d")!;
    const muxer = new Muxer({
      target: new ArrayBufferTarget(),
      video: { codec: "avc", width: largura, height: altura, frameRate: FPS_VIDEO },
      fastStart: "in-memory",
    });
    let erro: Error | null = null;
    let configurado = false; // o muxer já recebeu o avcC?
    let doNavegador = false; // o avcC veio pronto do navegador (então os quadros vão sem mexer)
    let quadros = 0;
    let pista = ""; // como veio o 1º quadro, para o diagnóstico quando falha
    const receber = (chunk: EncodedVideoChunk, meta?: EncodedVideoChunkMetadata) => {
      if (erro) return;
      try {
        const desc = meta?.decoderConfig?.description;
        if (quadros === 0) {
          const amostra = new Uint8Array(Math.min(chunk.byteLength, 12));
          if (chunk.byteLength) {
            const tudo = new Uint8Array(chunk.byteLength);
            chunk.copyTo(tudo);
            amostra.set(tudo.subarray(0, amostra.length));
          }
          pista =
            `1º quadro ${chunk.type}, ${chunk.byteLength} bytes [${hexInicio(amostra)}], ` +
            `decoderConfig ${meta?.decoderConfig === undefined ? "ausente" : meta.decoderConfig === null ? "null" : "presente"}, ` +
            `description ${desc ? `${(desc as ArrayBuffer).byteLength} bytes` : "ausente"}`;
        }
        if (!configurado && desc && (desc as ArrayBuffer).byteLength > 0 && formatoH264 === "avc") {
          configurado = true;
          doNavegador = true;
        }
        if (doNavegador) {
          muxer.addVideoChunk(chunk, meta);
        } else {
          const bruto = new Uint8Array(chunk.byteLength);
          chunk.copyTo(bruto);
          const { quadro, sps, pps } = normalizarQuadro(bruto);
          let metaQuadro: EncodedVideoChunkMetadata | undefined;
          if (!configurado) {
            if (!sps.length || !pps.length) throw new SemConfigH264(`sem SPS/PPS no quadro; ${pista}`);
            metaQuadro = {
              decoderConfig: {
                codec: codecDoSps(sps[0]),
                codedWidth: largura,
                codedHeight: altura,
                description: montarAvcC(sps, pps),
              },
            };
            configurado = true;
          }
          if (quadro.length) muxer.addVideoChunkRaw(quadro, chunk.type, chunk.timestamp, chunk.duration ?? 0, metaQuadro);
        }
        quadros++;
      } catch (e) {
        erro = e as Error;
      }
    };
    const codificador = new VideoEncoder({ output: receber, error: (e) => (erro = e) });
    codificador.configure({ ...configH264(codec, largura, altura), avc: { format: formatoH264 } });
    const total = duracao(dados, formato);
    const n = Math.ceil(total * FPS_VIDEO);
    const dur = 1_000_000 / FPS_VIDEO;
    try {
      for (let i = 0; i <= n; i++) {
        if (erro) throw erro;
        desenhar(ctx, dados, formato, Math.min(i / FPS_VIDEO, total), f, imagens);
        const quadro = new VideoFrame(canvas, { timestamp: Math.round(i * dur), duration: Math.round(dur) });
        codificador.encode(quadro, { keyFrame: i % (FPS_VIDEO * 2) === 0 });
        quadro.close();
        if (codificador.encodeQueueSize > 8 || i % 10 === 0) {
          setStatus(`Gerando MP4… ${Math.round((i / n) * 100)}%`);
          while (codificador.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 5));
          await espera();
        }
      }
      await codificador.flush();
    } finally {
      if (codificador.state !== "closed") codificador.close();
    }
    if (erro) throw erro;
    if (!configurado || quadros === 0) throw new SemConfigH264(quadros ? pista : "nenhum quadro saiu do codificador");
    muxer.finalize();
    return new Blob([muxer.target.buffer], { type: "video/mp4" });
  };

  /**
   * MP4 pelo codificador H.264 em WebAssembly: mesmo desenho quadro a quadro, sem depender do navegador ter
   * codificador de vídeo. Mais lento que o WebCodecs (uns 10 a 20 s), mas funciona no Firefox.
   */
  const gerarMp4Wasm = async () => {
    setStatus("Gerando MP4 pelo codificador do site… 0%");
    const f = fontesVideo();
    const [, imagens, hme] = await Promise.all([carregarFontesVideo(), emCarga, carregarHme()]);
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const cod = await hme.createH264MP4Encoder();
    try {
      cod.width = largura;
      cod.height = altura;
      cod.frameRate = FPS_VIDEO;
      cod.kbps = 8000;
      cod.speed = 10;
      cod.groupOfPictures = FPS_VIDEO * 2;
      cod.initialize();
      const total = duracao(dados, formato);
      const n = Math.ceil(total * FPS_VIDEO);
      for (let i = 0; i <= n; i++) {
        desenhar(ctx, dados, formato, Math.min(i / FPS_VIDEO, total), f, imagens);
        cod.addFrameRgba(ctx.getImageData(0, 0, largura, altura).data);
        if (i % 5 === 0) {
          setStatus(`Gerando MP4 pelo codificador do site… ${Math.round((i / n) * 100)}%`);
          await espera();
        }
      }
      cod.finalize();
      const bytes = cod.FS.readFile(cod.outputFilename);
      cod.FS.unlink(cod.outputFilename);
      if (!bytes.length) throw new Error("codificador WASM devolveu arquivo vazio");
      return new Blob([bytes.slice().buffer], { type: "video/mp4" });
    } finally {
      cod.delete();
    }
  };

  /** Grava a animação em tempo real com o MediaRecorder (WebM, ou MP4 quando é a única saída). */
  const gravarEmTempoReal = async (mime: string, rotulo: string) => {
    const f = fontesVideo();
    const [, imagens] = await Promise.all([carregarFontesVideo(), emCarga]);
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d")!;
    desenhar(ctx, dados, formato, 0, f, imagens);
    const stream = canvas.captureStream(FPS_VIDEO);
    const gravador = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8_000_000 });
    const partes: Blob[] = [];
    gravador.ondataavailable = (e) => e.data.size && partes.push(e.data);
    const terminou = new Promise<void>((r) => (gravador.onstop = () => r()));
    const total = duracao(dados, formato);
    gravador.start();
    const inicio = performance.now();
    await new Promise<void>((resolve) => {
      const passo = (agora: number) => {
        const t = (agora - inicio) / 1000;
        desenhar(ctx, dados, formato, Math.min(t, total), f, imagens);
        setStatus(`Gravando ${rotulo}… ${Math.min(100, Math.round((t / total) * 100))}%`);
        if (t < total + 0.3) requestAnimationFrame(passo);
        else resolve();
      };
      requestAnimationFrame(passo);
    });
    gravador.stop();
    await terminou;
    stream.getTracks().forEach((tr) => tr.stop());
    return new Blob(partes, { type: mime.split(";")[0] });
  };

  const tamanho = (blob: Blob) => `${(blob.size / 1024 / 1024).toFixed(1)} MB`;

  /** Sem as fontes do Top BR o vídeo sairia com a letra do aparelho: melhor não gerar e avisar. */
  const esperarFontes = async (registrar: (onde: string, e: unknown) => void) => {
    setStatus("Carregando as letras do vídeo…");
    try {
      await carregarFontesVideo();
      return true;
    } catch (e) {
      registrar("Letras do vídeo", e);
      setStatus(AVISO_SEM_FONTES);
      return false;
    }
  };

  const gerarMp4 = async () => {
    setOcupado(true);
    setUltimo(null);
    setDetalhe([]);
    const erros: string[] = [];
    const motivos = new Set<string>();
    const registrar = (onde: string, e: unknown, motivo?: string) => {
      console.warn(`[Top BR] ${onde} falhou:`, e);
      erros.push(`${onde}: ${descreverErro(e)}`);
      if (motivo) motivos.add(motivo);
    };
    try {
      if (!(await esperarFontes(registrar))) return;
      let blob: Blob | null = null;
      // 1) WebCodecs (rápido): cada perfil aceito, no jeito normal e em Annex B com o avcC montado aqui.
      if (codecsAtuais?.length && !mp4Falhou) {
        tentativas: for (const codec of codecsAtuais) {
          for (const modo of ["avc", "annexb"] as const) {
            try {
              blob = await gerarMp4WebCodecs(codec, modo);
              break tentativas;
            } catch (e) {
              registrar(`MP4 pelo WebCodecs (${codec}, ${modo})`, e, MOTIVO_WEBCODECS);
            }
          }
        }
        if (!blob) setMp4Falhou(true); // nas próximas vezes vai direto para o codificador do site
      }
      // 2) Codificador H.264 em WebAssembly (funciona no Firefox e onde não há WebCodecs).
      if (!blob && wasm) {
        try {
          blob = await gerarMp4Wasm();
        } catch (e) {
          registrar("MP4 pelo codificador WASM", e, MOTIVO_WASM);
          blob = null;
        }
      }
      // 3) MediaRecorder em MP4 (tempo real), onde existir.
      if (!blob && mp4Gravador) {
        try {
          blob = await gravarEmTempoReal(mp4Gravador, "MP4");
          if (!blob.size) throw new Error("gravador devolveu arquivo vazio");
        } catch (e) {
          registrar("MP4 pelo gravador", e);
          blob = null;
        }
      }
      if (blob) {
        entregar(blob, `${nomeBase}.mp4`);
        setStatus(`MP4 pronto (${tamanho(blob)}, ${largura}×${altura}). Pode mandar no WhatsApp, Instagram e X.`);
        erros.length = 0; // deu certo: os avisos das tentativas anteriores ficam só no console
        return;
      }
      const motivo = motivos.size ? ` Motivo provável: ${[...motivos].join(" ")}` : "";
      // Sem MP4 neste navegador: grava o WebM na hora, sem a pessoa precisar clicar de novo.
      if (webm) {
        try {
          const alt = await gravarEmTempoReal(webm, "WebM");
          if (alt.size) {
            entregar(alt, `${nomeBase}.webm`);
            setStatus(AVISO_SEM_MP4_WEBM + motivo);
            return;
          }
        } catch (e) {
          registrar("WebM de reserva", e);
        }
      }
      setStatus(AVISO_SEM_VIDEO + motivo);
    } catch (e) {
      registrar("MP4", e);
      setStatus(webm ? AVISO_SEM_MP4 : AVISO_SEM_VIDEO);
    } finally {
      setDetalhe(erros);
      setOcupado(false);
    }
  };

  const gravarWebm = async () => {
    if (!webm) return;
    setOcupado(true);
    setUltimo(null);
    setDetalhe([]);
    try {
      if (!(await esperarFontes((onde, e) => setDetalhe([`${onde}: ${descreverErro(e)}`])))) return;
      const blob = await gravarEmTempoReal(webm, "WebM");
      entregar(blob, `${nomeBase}.webm`);
      setStatus(`WebM pronto (${tamanho(blob)}, ${largura}×${altura}). Para WhatsApp e iPhone, prefira o MP4.`);
    } catch (e) {
      console.warn("[Top BR] WebM falhou:", e);
      setStatus("Este navegador não conseguiu gravar o WebM. Abra o Estúdio no Chrome, Edge ou Safari.");
    } finally {
      setOcupado(false);
    }
  };

  const compartilhar = async () => {
    if (!ultimo) return;
    try {
      await navigator.share({ files: [ultimo], title: "Top BR" });
    } catch {
      // cancelado pela pessoa ou recusado pelo sistema; o arquivo já foi baixado
    }
  };

  const textoPadrao =
    codecsAtuais === undefined
      ? `Verificando se este navegador gera MP4…`
      : modoMp4 === "webcodecs"
        ? `MP4 e WebM em ${largura}×${altura}; o MP4 sai em poucos segundos e abre no WhatsApp, iPhone e Instagram.`
        : modoMp4 === "wasm"
          ? `MP4 em ${largura}×${altura} pelo codificador do site (leva uns 10 a 30 s neste navegador) e abre no WhatsApp, iPhone e Instagram.`
          : modoMp4 === "gravador"
            ? `MP4 e WebM em ${largura}×${altura}, gravados em tempo real (uns ${Math.round(duracao(dados, formato))} s).`
            : `Este navegador não gera MP4 (use Chrome, Edge ou Safari atualizados). ${webm ? `O WebM sai em ${largura}×${altura}, mas não abre no WhatsApp nem no iPhone. ` : ""}`;

  if (dados.indisponivel) {
    return (
      <div className="previas unica">
        <p className="meta gif-aviso">{dados.indisponivel}</p>
      </div>
    );
  }

  return (
    <div className="previas gif">
      <div className="previa gif-previa">
        <div className="gif-formatos opcoes" role="group" aria-label="Formato da animação">
          {(Object.keys(FORMATOS) as Formato[]).map((id) => (
            <button key={id} type="button" aria-pressed={id === formato} onClick={() => setFormato(id)} disabled={ocupado}>
              {FORMATOS[id].rotulo}
            </button>
          ))}
        </div>
        {/* No PC a prévia fica à esquerda (360 px) e o texto e os botões ao lado. */}
        <div className="gif-corpo">
        <div className="previa-moldura pronta" style={{ aspectRatio: `${largura} / ${altura}` }}>
          <canvas
            ref={previa}
            width={largura}
            height={altura}
            aria-label={`Prévia da animação do top 15 ${dados.idioma === "en" ? "internacional " : ""}de ${dados.nome}${dados.raca ? ` (${dados.raca})` : ""}${dados.nivel && dados.idioma !== "en" ? " pelo nível da W3Champions" : ""}`}
          />
        </div>
        <div className="gif-lado">
        <p>
          <b>Animação do top 15{dados.idioma === "en" ? " internacional (em inglês)" : ""}{dados.raca ? ` · ${dados.raca}` : ""}{dados.nivel && dados.idioma !== "en" ? " · nível W3Champions" : ""}</b> · {Math.round(duracao(dados, formato))} s ·{" "}
          {dados.quadros.length} {dados.quadros.length === 1 ? "coleta" : "coletas"}
        </p>
        {dados.avisoRaca ? <p className="meta gif-aviso">{dados.avisoRaca}</p> : null}
        <div className="acoes">
          <button className="btn forte" type="button" onClick={gerarMp4} disabled={ocupado || codecsAtuais === undefined || modoMp4 === null}>
            Baixar MP4
          </button>
          {webm ? (
            <button className="btn" type="button" onClick={gravarWebm} disabled={ocupado}>
              Baixar WebM
            </button>
          ) : null}
          {ultimo && !ocupado ? (
            <button className="btn" type="button" onClick={compartilhar}>
              Compartilhar {ultimo.name.split(".").pop()?.toUpperCase()}
            </button>
          ) : null}
        </div>
        <p className="meta" role="status" aria-live="polite">
          {status || textoPadrao}
        </p>
        {detalhe.length && !ocupado ? (
          <details className="meta gif-detalhe">
            <summary>Detalhe técnico</summary>
            <ul>
              {detalhe.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </details>
        ) : null}
        </div>
        </div>
      </div>
    </div>
  );
}
