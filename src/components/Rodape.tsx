import Link from "@/components/LinkIntencao";
import { CONTAS, ESTADO, TEXTO_RITMO } from "@/lib/dados";
import { JOGOS } from "@/lib/jogos";
import { MARCA, MARCA_CARTAO, TEXTO_COPIAR_RODAPE } from "@/lib/marca";
import { dataDaColeta, jogosComDados, snapshotAtual } from "@/lib/ranking";
import { IconeJogo } from "./IconeJogo";
import { LogoIcone } from "./LogoIcone";
import { AtualizadoLocal } from "./rodape/AtualizadoLocal";
import { CopiarComando } from "./rodape/CopiarComando";
import { InstalarApp } from "./rodape/InstalarApp";
import { SincronizarAdmin } from "./rodape/SincronizarAdmin";
import { StatusFontes, type FonteStatus } from "./rodape/StatusFontes";
import { VoltarTopo } from "./rodape/VoltarTopo";

/** Situação de cada fonte, a partir de dados/estado.json (ou da data da última coleta, se faltar). */
function statusDasFontes(): FonteStatus[] {
  const grupos = new Map<string, FonteStatus>();
  for (const j of JOGOS) {
    const estado = ESTADO[j.id];
    const sucesso = estado ? estado.ultimoSucesso : (dataDaColeta(j.id)?.toISOString() ?? null);
    const nome = j.fonte.replace(/^API da /, "");
    const g = grupos.get(nome);
    if (!g) {
      grupos.set(nome, { nome, jogos: j.sigla, ultimoSucesso: sucesso, falhas: estado?.falhasSeguidas ?? 0 });
    } else {
      g.jogos += ` · ${j.sigla}`;
      g.falhas = Math.max(g.falhas, estado?.falhasSeguidas ?? 0);
      // Vale a coleta mais antiga do grupo: se um jogo da fonte atrasou, a fonte atrasou.
      if (!sucesso || !g.ultimoSucesso) g.ultimoSucesso = null;
      else if (sucesso < g.ultimoSucesso) g.ultimoSucesso = sucesso;
    }
  }
  return [...grupos.values()];
}

/** Brasileiros diferentes na coleta mais recente de cada jogo (contas do mesmo jogador contam uma vez). */
export function contarBrasileiros() {
  const jogadorDaConta = new Map(CONTAS.map((c) => [c.id, c.jogadorId]));
  const jogadores = new Set<string>();
  const jogos = jogosComDados();
  for (const id of jogos) {
    for (const e of snapshotAtual(id)?.entradas ?? []) jogadores.add(jogadorDaConta.get(e.contaId) ?? e.contaId);
  }
  return { jogadores: jogadores.size, jogos: jogos.length };
}

export function Rodape() {
  const ultima = JOGOS.map((j) => dataDaColeta(j.id))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  const total = contarBrasileiros();
  const fmt = new Intl.NumberFormat("pt-BR");
  return (
    <footer className="band rodape" id="sobre">
      <div className="faixa-bandeira" aria-hidden="true" />
      <div className="wrap rodape-topo">
        <div>
          <span className="logo-pe">
            <LogoIcone />
            {MARCA_CARTAO}
          </span>
          {total.jogadores > 0 ? (
            <p className="contador-br">
              Rastreando <b>{fmt.format(total.jogadores)}</b> brasileiros em <b>{total.jogos}</b>{" "}
              {total.jogos === 1 ? "jogo" : "jogos"}
            </p>
          ) : null}
        </div>
        <VoltarTopo />
      </div>
      <section className="wrap faixa-app" aria-labelledby="titulo-app">
        <div className="faixa-app-texto">
          <h3 id="titulo-app">Top BR no seu celular</h3>
          <p>Instale como aplicativo: abre direto da tela inicial, em tela cheia, sem procurar o link.</p>
        </div>
        <InstalarApp />
        {TEXTO_COPIAR_RODAPE ? (
          <div className="faixa-app-copiar">
            <span>Copie e cole:</span>
            <CopiarComando texto={TEXTO_COPIAR_RODAPE} rotulo="Texto para copiar" />
          </div>
        ) : null}
      </section>
      <div className="wrap fcols">
        <nav aria-label="Rankings por jogo">
          <h3>Rankings</h3>
          <ul className="links-jogos">
            {JOGOS.map((j) => (
              <li key={j.id}>
                <Link href={`/ranking/${j.id}`}>
                  <IconeJogo id={j.id} tamanho={22} />
                  <span className="so-largo">{j.nome}</span>
                  <span className="so-estreito">{j.sigla}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <h3>Fontes</h3>
          <StatusFontes fontes={statusDasFontes()} />
          <p className="aviso-fontes">
            Dados públicos dos ladders, coletados {TEXTO_RITMO}, todos os jogos juntos. Nenhuma fonte é oficial da Microsoft ou da
            Blizzard. <Link href="/sobre">Saiba mais</Link>.
          </p>
        </div>
        <nav aria-label="Ajuda">
          <h3>Ajuda</h3>
          <ul className="links-rodape">
            <li>
              <Link href="/sobre">Como o ranking funciona</Link>
            </li>
            <li>
              <Link href="/sobre#pedidos">Incluir, corrigir ou remover um jogador</Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Projeto">
          <h3>Projeto</h3>
          <ul className="links-rodape">
            <li>
              <Link href="/jogadores">Todos os jogadores</Link>
            </li>
            <li>
              <Link href="/cartoes">Cartões para redes sociais</Link>
            </li>
            <li>
              <Link href="/sobre">Sobre o Top BR</Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="wrap assinatura">
        <span>
          Um projeto de <b>{MARCA.autor}</b>
        </span>
        <span className="sincronizar">
          {ultima ? <AtualizadoLocal iso={ultima.toISOString()} /> : null}
          <SincronizarAdmin />
        </span>
      </div>
    </footer>
  );
}
