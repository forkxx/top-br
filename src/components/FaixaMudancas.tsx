import Link from "@/components/LinkIntencao";
import type { CSSProperties, ReactNode } from "react";
import { ChipJogo } from "./ChipJogo";
import { buscarJogo } from "@/lib/jogos";
import type { Mudanca } from "@/lib/mudancas";

function Item({ m, comJogo, foco }: { m: Mudanca; comJogo: boolean; foco: boolean }) {
  const jogo = buscarJogo(m.jogoId)!;
  const tab = foco ? undefined : -1;
  const nome = (nick: string, slug: string) => (
    <Link href={`/jogador/${slug}#${m.jogoId}`} tabIndex={tab}>
      {nick}
    </Link>
  );
  let seta = "▲";
  let classe = "up";
  let texto: ReactNode;
  switch (m.tipo) {
    case "lider":
      seta = "★";
      classe = "ouro";
      texto = (
        <>
          {nome(m.nick, m.slug)} tomou a liderança de {nome(m.outroNick!, m.outroSlug!)}
        </>
      );
      break;
    case "passou":
      texto = (
        <>
          {nome(m.nick, m.slug)} passou {nome(m.outroNick!, m.outroSlug!)} e chegou a #{m.posicao}
        </>
      );
      break;
    case "subiu":
      texto = (
        <>
          {nome(m.nick, m.slug)} subiu {m.valor} posições, agora #{m.posicao}
        </>
      );
      break;
    case "caiu":
      seta = "▼";
      classe = "down";
      texto = (
        <>
          {nome(m.nick, m.slug)} caiu {m.valor} posições, agora #{m.posicao}
        </>
      );
      break;
    case "entrou":
      seta = "●";
      classe = "novo";
      texto = (
        <>
          {nome(m.nick, m.slug)} entrou no top em #{m.posicao}
        </>
      );
      break;
    case "elo":
      texto = (
        <>
          {nome(m.nick, m.slug)} ganhou +{m.valor} de {jogo.rating}
        </>
      );
      break;
  }
  return (
    <li className="faixa-item">
      <i className={classe} aria-hidden="true">
        {seta}
      </i>
      {comJogo ? <ChipJogo jogo={jogo} comCor soIcone /> : null}
      <span>
        {texto} <small>{m.janela}</small>
      </span>
    </li>
  );
}

/**
 * Faixa de últimas mudanças, rolando devagar. A lista aparece duas vezes para o giro
 * não ter emenda; a cópia fica escondida dos leitores de tela e fora do Tab.
 * Para ao passar o mouse ou focar, e fica parada com "reduzir movimento".
 */
export function FaixaMudancas({ mudancas, comJogo = false }: { mudancas: Mudanca[]; comJogo?: boolean }) {
  if (mudancas.length === 0) return null;
  const estilo = { "--duracao": `${Math.max(24, mudancas.length * 7)}s` } as CSSProperties;
  return (
    <section className="faixa" aria-label="Últimas mudanças no ranking">
      <span className="faixa-rotulo" aria-hidden="true">
        Últimas mudanças
      </span>
      {/* No celular a faixa mostra pouco mais de um item: "Ver todas" abre a lista inteira, parada. */}
      <details className="faixa-todas">
        <summary>Ver todas ({mudancas.length})</summary>
        <ul className="faixa-lista" aria-label="Todas as mudanças das últimas 24 horas">
          {mudancas.map((m) => (
            <Item key={m.id} m={m} comJogo={comJogo} foco />
          ))}
        </ul>
      </details>
      <div className="faixa-janela">
        <div className="faixa-trilho" style={estilo}>
          <ul>
            {mudancas.map((m) => (
              <Item key={m.id} m={m} comJogo={comJogo} foco />
            ))}
          </ul>
          <ul aria-hidden="true" className="faixa-copia">
            {mudancas.map((m) => (
              <Item key={m.id} m={m} comJogo={comJogo} foco={false} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
