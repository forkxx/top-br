import Link from "@/components/LinkIntencao";
import type { CSSProperties, ReactNode } from "react";
import { HORAS_ENTRE_COLETAS } from "@/lib/dados";
import { racaAvatar } from "@/lib/faccoes";
import { dataHora } from "@/lib/formato";
import { TOP_HOJE, resumoHoje, type ResumoHoje } from "@/lib/hoje";
import { JOGOS, buscarJogo } from "@/lib/jogos";
import type { JogoId, LinhaVisivel } from "@/lib/tipos";
import { Avatar } from "./Avatar";
import { IconeJogo } from "./IconeJogo";
import { estiloDoJogo } from "./PaginaRanking";

function Nome({ slug, nick, jogoId }: { slug: string; nick: string; jogoId: JogoId }) {
  return (
    <Link href={`/jogador/${slug}#${jogoId}`} title={nick}>
      {nick}
    </Link>
  );
}

/** Ícones dos rótulos (traço simples, herdam a cor do texto). */
const ICONES = {
  alta: "M3 17l6-6 4 4 8-8M15 7h6v6",
  queda: "M3 7l6 6 4-4 8 8M15 17h6v-6",
  elo: "M13 2L4 14h7l-1 8 9-12h-7z",
  entrou: "M10 17l5-5-5-5M15 12H3M14 3h6v18h-6",
  saiu: "M14 17l5-5-5-5M19 12H7M10 3H4v18h6",
} as const;

function Icone({ tipo }: { tipo: keyof typeof ICONES }) {
  return (
    <svg className="hoje-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONES[tipo]} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Bloco grande (maior alta, maior queda, mais ELO): número, foto, nick e de → para. */
function Bloco({
  rotulo,
  icone,
  classe,
  linha,
  valor,
  dePara,
  vazio,
}: {
  rotulo: string;
  icone: keyof typeof ICONES;
  classe: "up" | "down";
  linha: LinhaVisivel | null;
  valor: string;
  dePara: ReactNode;
  vazio: string;
}) {
  return (
    <div className={`hoje-bloco ${classe}`}>
      <span className="hoje-bloco-rotulo">
        <Icone tipo={icone} />
        {rotulo}
      </span>
      {linha ? (
        <>
          <b className="hoje-bloco-valor">{valor}</b>
          <Avatar nome={linha.nick} fotoUrl={linha.fotoUrl} tamanho={38} raca={racaAvatar(linha.jogoId, linha)} />
          <span className="hoje-bloco-nome">
            <Nome slug={linha.slug} nick={linha.nick} jogoId={linha.jogoId} />
          </span>
          <span className="hoje-bloco-depara">{dePara}</span>
        </>
      ) : (
        <span className="hoje-bloco-vazio">{vazio}</span>
      )}
    </div>
  );
}

function Linha({ rotulo, classe, icone, children }: { rotulo: string; classe: string; icone: keyof typeof ICONES; children: ReactNode }) {
  return (
    <div className={`hoje-linha ${classe}`}>
      <dt>
        <Icone tipo={icone} />
        {rotulo}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Quando o painel do jogo deve ter dados: 24 h depois da primeira coleta, com a folga da comparação. */
function previsao(primeira: string) {
  return new Date(new Date(primeira).getTime() + (24 - HORAS_ENTRE_COLETAS) * 3600_000);
}

const formatarAgitacao = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const Seta = ({ classe }: { classe: "up" | "down" }) => <span className={`hoje-seta ${classe}`}>→</span>;

function CartaoHoje({ r, comTitulo, agitado }: { r: ResumoHoje; comTitulo: boolean; agitado: boolean }) {
  const jogo = buscarJogo(r.jogoId)!;
  const { maiorAlta: alta, maiorQueda: queda, maisElo: elo } = r;
  const semMovimentoNoTop = !r.entraram.length && !r.sairam.length;
  return (
    <article className={`hoje-cartao${agitado ? " hoje-agitado" : ""}`} style={estiloDoJogo(jogo)}>
      {comTitulo ? (
        <h3 className="hoje-jogo">
          <IconeJogo id={jogo.id} className="hoje-jogo-icone" /> {jogo.nome}
          {agitado ? <span className="hoje-selo">Mais agitado do dia</span> : null}
        </h3>
      ) : null}
      {!r.temDados ? (
        <p className="hoje-vazio">
          {r.temporadaNova
            ? `Temporada ${r.temporadaNova.temporada} começou em ${dataHora(new Date(r.temporadaNova.inicio))}: o ranking zerou e já tem ${r.temporadaNova.jogadores} ${r.temporadaNova.jogadores === 1 ? "brasileiro ranqueado" : "brasileiros ranqueados"}. O resumo do dia volta por volta de ${dataHora(previsao(r.temporadaNova.inicio))}.`
            : r.primeiraColeta
            ? `Ainda não há 24 horas de coletas para comparar: a primeira coleta deste jogo foi em ${dataHora(new Date(r.primeiraColeta))}. O resumo do dia aparece por volta de ${dataHora(previsao(r.primeiraColeta))}.`
            : "Sem dados ainda: a coleta deste jogo ainda não trouxe resultados."}
        </p>
      ) : (
        <>
          <div className="hoje-contas">
            <span className="up">▲ {r.subiram} subiram</span>
            <span className="down">▼ {r.cairam} caíram</span>
            <span>= {r.iguais} iguais</span>
          </div>
          <div className="hoje-blocos">
            <Bloco
              rotulo="Maior alta"
              icone="alta"
              classe="up"
              linha={alta}
              valor={alta ? `▲${alta.variacaoPosicao}` : ""}
              dePara={alta ? <>#{alta.posicaoAnterior} <Seta classe="up" /> <b>#{alta.posicao}</b></> : null}
              vazio="Ninguém subiu"
            />
            <Bloco
              rotulo="Maior queda"
              icone="queda"
              classe="down"
              linha={queda}
              valor={queda ? `▼${-queda.variacaoPosicao}` : ""}
              dePara={queda ? <>#{queda.posicaoAnterior} <Seta classe="down" /> <b>#{queda.posicao}</b></> : null}
              vazio="Ninguém caiu"
            />
            <Bloco
              rotulo={`Mais ${jogo.rating}`}
              icone="elo"
              classe="up"
              linha={elo}
              valor={elo ? `+${elo.variacaoElo}` : ""}
              dePara={elo ? <>{elo.elo - elo.variacaoElo} <Seta classe="up" /> <b>{elo.elo}</b></> : null}
              vazio={`Ninguém ganhou ${jogo.rating}`}
            />
          </div>
          {semMovimentoNoTop ? (
            <p className="hoje-calmo">Top {TOP_HOJE} sem entradas nem saídas hoje</p>
          ) : (
            <dl className="hoje-lista">
              {r.entraram.length ? (
                <Linha rotulo={`Entraram no top ${TOP_HOJE}`} classe="novo" icone="entrou">
                  {r.entraram.map((l, i) => (
                    <span key={l.id}>
                      {i ? ", " : ""}
                      <Nome slug={l.slug} nick={l.nick} jogoId={r.jogoId} />{" "}
                      <span className="meta">{l.posicaoAnterior === null ? `#${l.posicao}` : `#${l.posicaoAnterior} → #${l.posicao}`}</span>
                    </span>
                  ))}
                </Linha>
              ) : null}
              {r.sairam.length ? (
                <Linha rotulo={`Saíram do top ${TOP_HOJE}`} classe="down" icone="saiu">
                  {r.sairam.map((s, i) => (
                    <span key={s.slug}>
                      {i ? ", " : ""}
                      <Nome slug={s.slug} nick={s.nick} jogoId={r.jogoId} />{" "}
                      <span className="meta">
                        #{s.antes} → {s.agora === null ? "fora do ranking" : `#${s.agora}`}
                      </span>
                    </span>
                  ))}
                </Linha>
              ) : null}
            </dl>
          )}
        </>
      )}
      {r.temDados && r.desde ? <p className="meta hoje-janela">
          {r.giro} posições trocadas · agitação {formatarAgitacao(r.agitacao)} · comparado com a coleta de {dataHora(new Date(r.desde))}.
        </p> : null}
    </article>
  );
}

/** 6º cartão da página inicial: a soma dos jogos e uma barra de posições trocadas por jogo. */
function CartaoTotal({ resumos }: { resumos: ResumoHoje[] }) {
  const com = resumos.filter((r) => r.temDados);
  if (com.length < 2) return null;
  const subiram = com.reduce((t, r) => t + r.subiram, 0);
  const cairam = com.reduce((t, r) => t + r.cairam, 0);
  const iguais = com.reduce((t, r) => t + r.iguais, 0);
  const maior = Math.max(1, ...com.map((r) => r.giro));
  const ordem = [...com].sort((a, b) => b.giro - a.giro);
  return (
    <article className="hoje-cartao hoje-total">
      <h3 className="hoje-jogo">Os {com.length} jogos</h3>
      <div className="hoje-contas">
        <span className="up">▲ {subiram.toLocaleString("pt-BR")} subiram</span>
        <span className="down">▼ {cairam.toLocaleString("pt-BR")} caíram</span>
        <span>= {iguais.toLocaleString("pt-BR")} iguais</span>
      </div>
      <p className="hoje-total-titulo">Posições trocadas em 24 h</p>
      <ul className="hoje-total-barras">
        {ordem.map((r) => {
          const jogo = buscarJogo(r.jogoId)!;
          return (
            <li key={r.jogoId} style={estiloDoJogo(jogo)}>
              <span>
                <IconeJogo id={jogo.id} className="hoje-total-icone" /> {jogo.sigla}
              </span>
              <i aria-hidden="true">
                <b style={{ width: `${Math.max(2, (r.giro / maior) * 100)}%` }} />
              </i>
              <span className="num">{r.giro.toLocaleString("pt-BR")}</span>
            </li>
          );
        })}
      </ul>
    </article>
  );
}

/**
 * Painel "Hoje": o que mudou nas últimas 24 h. Na página principal mostra todos os jogos,
 * do que mais mexeu para o que menos mexeu; na página de um jogo, só aquele.
 */
export function PainelHoje({ jogoId }: { jogoId?: JogoId }) {
  const resumos = (jogoId ? [jogoId] : JOGOS.map((j) => j.id)).map((id) => resumoHoje(id));
  if (!jogoId) resumos.sort((a, b) => Number(b.temDados) - Number(a.temDados) || b.agitacao - a.agitacao || b.giro - a.giro);
  const agitado = !jogoId && resumos.filter((r) => r.temDados).length > 1 && resumos[0].agitacao > 0 ? resumos[0].jogoId : null;
  return (
    <section className={`band hoje${jogoId ? " hoje-um" : " superficie"}`} aria-labelledby="hoje-titulo">
      <div className="wrap">
        <h2 id="hoje-titulo">Hoje</h2>
        <p className="meta intro">
          {jogoId ? "O que mudou no ranking nas últimas 24 horas." : "O que mudou no ranking de cada jogo nas últimas 24 horas."}
        </p>
        <div className="hoje-grade" style={{ "--n": resumos.length } as CSSProperties}>
          {resumos.map((r) => (
            <CartaoHoje key={r.jogoId} r={r} comTitulo={!jogoId} agitado={r.jogoId === agitado} />
          ))}
          {jogoId ? null : <CartaoTotal resumos={resumos} />}
        </div>
      </div>
    </section>
  );
}
