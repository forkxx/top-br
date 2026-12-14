"use client";

// Seção "Confrontos" do perfil: contra quem o jogador mais ganhou e mais perdeu ELO em 7 dias,
// 30 dias, 1 ano e em todo o histórico guardado. Os números vêm prontos do build; aqui só troca o período.

import { useState } from "react";
import Link from "./LinkIntencao";
import type { Adversario, ConfrontosConta, OrigemAdversario } from "@/lib/partidas";
import { PERIODOS_CONFRONTO, type PeriodoConfronto } from "@/lib/formato-partidas";

const ORIGENS: { id: OrigemAdversario; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "br", rotulo: "Brasil" },
  { id: "int", rotulo: "Internacional" },
];
const CONTRA: Record<OrigemAdversario, string> = { todos: "", br: " de brasileiros", int: " de estrangeiros" };

const data = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Sao_Paulo" });

function bandeira(pais: string | null) {
  if (!pais || !/^[a-z]{2}$/i.test(pais)) return null;
  return String.fromCodePoint(...[...pais.toUpperCase()].map((l) => 0x1f1e6 + l.charCodeAt(0) - 65));
}

function Linha({ a, rotulo }: { a: Adversario; rotulo: string }) {
  const b = bandeira(a.pais);
  const nome = a.slug ? (
    <Link href={`/jogador/${a.slug}/`} className="conf-nick">
      {a.nick}
    </Link>
  ) : (
    <span className="conf-nick">{a.nick}</span>
  );
  return (
    <li className="conf-item">
      <span className="conf-pais" title={a.pais ? a.pais.toUpperCase() : "país não informado"} aria-label={a.pais ? `país: ${a.pais.toUpperCase()}` : "país não informado"}>
        {b ?? "·"}
      </span>
      <span className="conf-quem">
        {nome}
        <small>
          {a.vitorias + a.derrotas} {a.vitorias + a.derrotas === 1 ? "partida" : "partidas"} · {a.vitorias}V {a.derrotas}D
        </small>
      </span>
      <b className={a.saldo > 0 ? "conf-saldo up" : "conf-saldo down"} aria-label={`${a.saldo > 0 ? "ganhou" : "perdeu"} ${Math.abs(a.saldo)} de ${rotulo}`}>
        {a.saldo > 0 ? "+" : "−"}
        {Math.abs(a.saldo)}
      </b>
    </li>
  );
}

function Coluna({ titulo, lista, vazio, rotulo, tipo }: { titulo: string; lista: Adversario[]; vazio: string; rotulo: string; tipo: "ganhou" | "perdeu" }) {
  return (
    <div className={`conf-coluna conf-${tipo}`}>
      <h4>{titulo}</h4>
      {lista.length ? (
        <ol className="conf-lista">
          {lista.map((a) => (
            <Linha key={`${a.nick}|${a.pais}`} a={a} rotulo={rotulo} />
          ))}
        </ol>
      ) : (
        <p className="conf-vazio">{vazio}</p>
      )}
    </div>
  );
}

export function Confrontos({ dados, rotulo, alcance }: { dados: ConfrontosConta; rotulo: string; alcance: string }) {
  const [periodo, setPeriodo] = useState<PeriodoConfronto>("7d");
  const [origem, setOrigem] = useState<OrigemAdversario>("todos");
  const titulo = (
    <h3 className="conf-titulo">
      Confrontos <span className="meta">· contra quem mais ganhou e mais perdeu {rotulo} no 1v1</span>
    </h3>
  );
  if (dados.estado !== "ok") {
    return (
      <div className="confrontos">
        {titulo}
        <p className="conf-aviso">
          {dados.estado === "sem-fonte"
            ? alcance
            : "As partidas desta conta ainda não foram lidas. A coleta de partidas começou em 14/12/2026 e lê algumas contas por vez; os confrontos aparecem aqui nas próximas atualizações."}
        </p>
      </div>
    );
  }
  const per = dados.periodos.find((x) => x.periodo === periodo)!;
  const p = { ...per.por[origem], parcialDesde: per.parcialDesde };
  return (
    <div className="confrontos">
      {titulo}
      <div className="conf-periodos" role="group" aria-label="Período">
        {PERIODOS_CONFRONTO.map((o) => (
          <button key={o.id} type="button" className="chip" aria-pressed={o.id === periodo} onClick={() => setPeriodo(o.id)}>
            {o.rotulo}
          </button>
        ))}
      </div>
      <div className="conf-periodos conf-origens" role="group" aria-label="Adversários">
        {ORIGENS.map((o) => (
          <button key={o.id} type="button" className="chip" aria-pressed={o.id === origem} onClick={() => setOrigem(o.id)}>
            {o.rotulo}
            <small>{per.por[o.id].partidas}</small>
          </button>
        ))}
      </div>
      {p.partidas === 0 ? (
        <p className="conf-vazio conf-vazio-geral">Nenhuma partida 1v1 ranqueada{CONTRA[origem] ? ` contra${CONTRA[origem].replace(" de", "")}` : ""} guardada neste período.</p>
      ) : (
        <div className="conf-grade">
          <Coluna titulo={`Mais ganhou ${rotulo} contra`} lista={p.ganhou} vazio={`Não ganhou ${rotulo} de ${origem === "todos" ? "ninguém" : origem === "br" ? "nenhum brasileiro" : "nenhum estrangeiro"} no período.`} rotulo={rotulo} tipo="ganhou" />
          <Coluna titulo={`Mais perdeu ${rotulo} contra`} lista={p.perdeu} vazio={`Não perdeu ${rotulo} para ${origem === "todos" ? "ninguém" : origem === "br" ? "nenhum brasileiro" : "nenhum estrangeiro"} no período.`} rotulo={rotulo} tipo="perdeu" />
        </div>
      )}
      <p className="conf-nota meta">
        {p.partidas > 0 ? `${p.partidas} ${p.partidas === 1 ? "partida" : "partidas"}${CONTRA[origem] ? ` contra${CONTRA[origem].replace(" de", "")}` : ""} no período. ` : ""}
        {p.parcialDesde ? `Histórico guardado desde ${data(p.parcialDesde)}: o período ainda não está completo. ` : ""}
        {alcance} Atualizado em {data(dados.atualizadoEm)}.
      </p>
    </div>
  );
}
