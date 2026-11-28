"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FORMATOS, MODELOS, ehModelo, urlCartao, type ModeloCartao } from "@/lib/cartoes";
import { JOGOS, PERIODOS, PERIODO_PADRAO, ehJogoId, ehPeriodo } from "@/lib/jogos";
import type { JogoId, Periodo } from "@/lib/tipos";

function Opcoes<T extends string>({
  legenda,
  opcoes,
  valor,
  aoMudar,
}: {
  legenda: string;
  opcoes: { id: T; rotulo: string }[];
  valor: T;
  aoMudar: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend>{legenda}</legend>
      <div className="opcoes">
        {opcoes.map((o) => (
          <button key={o.id} type="button" aria-pressed={o.id === valor} onClick={() => aoMudar(o.id)}>
            {o.rotulo}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function EstudioCartoes({ legendas }: { legendas: Record<string, string> }) {
  const busca = useSearchParams();
  const j = busca.get("jogo") ?? "";
  const p = busca.get("periodo") ?? "";
  const m = busca.get("modelo") ?? "";
  const [jogo, setJogo] = useState<JogoId>(ehJogoId(j) ? j : JOGOS[0].id);
  const [periodo, setPeriodo] = useState<Periodo>(ehPeriodo(p) ? p : PERIODO_PADRAO);
  const [modelo, setModelo] = useState<ModeloCartao>(ehModelo(m) ? m : "top10");
  const [copiado, setCopiado] = useState<"" | "ok" | "erro">("");

  const atualizar = (novo: { jogo?: JogoId; periodo?: Periodo; modelo?: ModeloCartao }) => {
    const estado = { jogo, periodo, modelo, ...novo };
    if (novo.jogo) setJogo(novo.jogo);
    if (novo.periodo) setPeriodo(novo.periodo);
    if (novo.modelo) setModelo(novo.modelo);
    setCopiado("");
    window.history.replaceState(null, "", `?jogo=${estado.jogo}&periodo=${estado.periodo}&modelo=${estado.modelo}`);
  };

  const legenda = legendas[`${jogo}|${periodo}|${modelo}`] ?? "";
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(legenda);
      setCopiado("ok");
    } catch {
      setCopiado("erro");
    }
  };

  return (
    <div className="estudio">
      <div className="controles">
        <Opcoes
          legenda="Jogo"
          opcoes={JOGOS.map((x) => ({ id: x.id, rotulo: x.sigla }))}
          valor={jogo}
          aoMudar={(v) => atualizar({ jogo: v })}
        />
        <Opcoes
          legenda="Período"
          opcoes={PERIODOS.map((x) => ({ id: x.id, rotulo: x.rotulo }))}
          valor={periodo}
          aoMudar={(v) => atualizar({ periodo: v })}
        />
        <Opcoes legenda="Modelo" opcoes={MODELOS} valor={modelo} aoMudar={(v) => atualizar({ modelo: v })} />
        <div className="legenda">
          <p style={{ whiteSpace: "pre-line" }}>{legenda}</p>
          <button className="btn" type="button" onClick={copiar}>
            {copiado === "ok" ? "Legenda copiada" : copiado === "erro" ? "Não foi possível copiar" : "Copiar legenda"}
          </button>
        </div>
      </div>
      <div className="previas">
        {FORMATOS.map((f) => {
          const src = urlCartao(jogo, periodo, modelo, f.id);
          return (
            <div className={`previa${f.id === "stories" ? " story" : ""}`} key={f.id}>
              {/* eslint-disable-next-line @next/next/no-img-element -- a imagem já é o PNG final */}
              <img src={src} width={f.largura} height={f.altura} alt={`Prévia do cartão ${f.rotulo}`} />
              <p>{f.rotulo}</p>
              <a className="btn" href={src} download={`topbr-${jogo}-${periodo}-${modelo}-${f.id}.png`}>
                Baixar PNG
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
