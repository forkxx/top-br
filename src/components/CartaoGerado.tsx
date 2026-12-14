"use client";

import { useEffect, useRef, useState } from "react";
import type { ModeloGerado } from "@/lib/gerador-cartao";
import type { JogoId, Periodo } from "@/lib/tipos";
import { useVersaoCartoes } from "./PilulaColeta";

// Cartões de jogador gerados na hora, no navegador. O gerador (e o motor de ~1,4 MB) só é
// baixado na primeira vez que um cartão é pedido.

const carregar = () => import("@/lib/gerador-cartao");

type Estado = { fase: "parado" | "gerando" | "erro" } | { fase: "pronto"; blob: Blob; url: string };

/** Gera o PNG do cartão enquanto `ativo` (a prévia do estúdio gera assim que aparece). */
function useCartao(jogo: JogoId, slug: string, periodo: Periodo, modelo: ModeloGerado, ligado: boolean) {
  const [pedido, setPedido] = useState(0);
  // Versão dos cartões no ar: quando sai uma coleta nova, o cartão é gerado de novo com os dados
  // novos, sem precisar recarregar a página. No estúdio é null enquanto confere; fora dele, "".
  const versao = useVersaoCartoes();
  const ativo = ligado && versao !== null;
  const chave = `${jogo}|${slug}|${periodo}|${modelo}|${pedido}|${versao}`;
  // O resultado guarda a chave do pedido: enquanto não bate com a atual, o cartão está sendo gerado.
  const [resultado, setResultado] = useState<{ chave: string; estado: Estado }>({ chave: "", estado: { fase: "parado" } });
  useEffect(() => {
    if (!ativo || !slug) return;
    let vivo = true;
    let url = "";
    carregar()
      .then((g) => g.gerarCartao(jogo, slug, versao ?? ""))
      .then((blob) => {
        if (!vivo) return;
        if (!blob) return setResultado({ chave, estado: { fase: "erro" } });
        url = URL.createObjectURL(blob);
        setResultado({ chave, estado: { fase: "pronto", blob, url } });
      })
      .catch(() => vivo && setResultado({ chave, estado: { fase: "erro" } }));
    return () => {
      vivo = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [jogo, slug, periodo, modelo, ativo, chave, versao]);
  const estado: Estado = !ligado || !slug ? { fase: "parado" } : !ativo ? { fase: "gerando" } : resultado.chave === chave ? resultado.estado : { fase: "gerando" };
  return { estado, tentarDeNovo: () => setPedido((n) => n + 1) };
}

/**
 * Entrega o PNG: no celular abre o menu de compartilhar (com "Salvar imagem" no iPhone e no Android),
 * no computador baixa o arquivo. Se o menu não abrir, cai no download comum.
 */
export async function entregarPng(blob: Blob, arquivo: string) {
  const toque = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  if (toque && typeof File === "function" && navigator.canShare) {
    const file = new File([blob], arquivo, { type: "image/png" });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = arquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function Esqueleto({ texto }: { texto: string }) {
  return (
    <>
      <span className="esq previa-esq" aria-hidden="true" />
      <span className="gerando" role="status">
        {texto}
      </span>
    </>
  );
}

/** Prévia do estúdio para os cartões de jogador: gera na hora, com o mesmo visual dos PNGs do build. */
export function PreviaGerada({
  jogo,
  slug,
  periodo,
  modelo,
  largura,
  altura,
  rotulo,
  medida,
  arquivo,
  classe,
}: {
  jogo: JogoId;
  slug: string;
  periodo: Periodo;
  modelo: ModeloGerado;
  largura: number;
  altura: number;
  rotulo: string;
  medida: string;
  arquivo: string;
  classe: string;
}) {
  const { estado, tentarDeNovo } = useCartao(jogo, slug, periodo, modelo, true);
  return (
    <div className={`previa ${classe}`}>
      <div className={`previa-moldura${estado.fase === "pronto" ? " pronta" : ""}`} style={{ aspectRatio: `${largura} / ${altura}` }}>
        {estado.fase === "pronto" ? (
          // eslint-disable-next-line @next/next/no-img-element -- a imagem já é o PNG final, gerado aqui
          <img src={estado.url} width={largura} height={altura} alt={`Prévia do cartão ${rotulo}`} />
        ) : estado.fase === "erro" ? (
          <span className="gerando erro">Não foi possível gerar o cartão.</span>
        ) : (
          <Esqueleto texto="Gerando o cartão…" />
        )}
      </div>
      <p>
        <b>{rotulo}</b> · {medida}
      </p>
      {estado.fase === "erro" ? (
        <button className="btn" type="button" onClick={tentarDeNovo}>
          Tentar de novo
        </button>
      ) : (
        <button
          className="btn"
          type="button"
          disabled={estado.fase !== "pronto"}
          onClick={() => estado.fase === "pronto" && entregarPng(estado.blob, arquivo)}
        >
          {estado.fase === "pronto" ? "Baixar PNG" : "Gerando…"}
        </button>
      )}
    </div>
  );
}

/** Botão do perfil: gera o cartão no clique e mostra a prévia com o botão de baixar. */
export function GerarCartaoPerfil({
  jogo,
  slug,
  periodo = "7d",
  modelo,
  rotulo,
  arquivo,
}: {
  jogo: JogoId;
  slug: string;
  periodo?: Periodo;
  modelo: ModeloGerado;
  rotulo: string;
  arquivo: string;
}) {
  const [ativo, setAtivo] = useState(false);
  const { estado, tentarDeNovo } = useCartao(jogo, slug, periodo, modelo, ativo);
  const painel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (estado.fase === "pronto") painel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [estado.fase]);
  if (!ativo) {
    return (
      <button className="btn forte" type="button" onClick={() => setAtivo(true)}>
        {rotulo}
      </button>
    );
  }
  return (
    <div className={`gerado gerado-${modelo}`} ref={painel}>
      {estado.fase === "pronto" ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- a imagem já é o PNG final, gerado aqui */}
          <img src={estado.url} alt={`Cartão ${rotulo}`} />
          <div className="acoes">
            <button className="btn forte" type="button" onClick={() => entregarPng(estado.blob, arquivo)}>
              Baixar PNG
            </button>
            <button className="btn" type="button" onClick={() => setAtivo(false)}>
              Fechar
            </button>
          </div>
          <p className="meta">No celular, se o botão não salvar, toque e segure a imagem.</p>
        </>
      ) : estado.fase === "erro" ? (
        <div className="acoes">
          <span className="meta">Não foi possível gerar o cartão.</span>
          <button className="btn" type="button" onClick={tentarDeNovo}>
            Tentar de novo
          </button>
        </div>
      ) : (
        <span className="btn" aria-busy="true" role="status">
          Gerando o cartão…
        </span>
      )}
    </div>
  );
}

/** Legenda do cartão de jogador, calculada no navegador com os mesmos dados do cartão. */
export function useLegendaGerada(jogo: JogoId, slug: string, periodo: Periodo, modelo: ModeloGerado, ligado: boolean) {
  const versao = useVersaoCartoes();
  const ativo = ligado && versao !== null;
  const chave = `${jogo}|${slug}|${periodo}|${modelo}|${versao}`;
  const [legenda, setLegenda] = useState({ chave: "", texto: "" });
  useEffect(() => {
    if (!ativo || !slug) return;
    let vivo = true;
    carregar()
      .then((g) => g.legendaGerada(jogo, slug, versao ?? ""))
      .then((texto) => vivo && setLegenda({ chave, texto }))
      .catch(() => vivo && setLegenda({ chave, texto: "" }));
    return () => {
      vivo = false;
    };
  }, [jogo, slug, periodo, modelo, ativo, chave, versao]);
  return ativo && legenda.chave === chave ? legenda.texto : "";
}
