import Link from "@/components/LinkIntencao";
import { CONTAS, ESTADO, TEXTO_RITMO } from "@/lib/dados";
import { JOGOS } from "@/lib/jogos";
import { MARCA, MARCA_CARTAO } from "@/lib/marca";
import { dataDaColeta, jogosComDados, snapshotAtual } from "@/lib/ranking";
import { IconeJogo } from "./IconeJogo";
import { LogoIcone } from "./LogoIcone";
import { AtualizadoLocal } from "./rodape/AtualizadoLocal";
import { InstalarApp } from "./rodape/InstalarApp";
import { Sanfona } from "./rodape/Sanfona";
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
  const contas = jogos.reduce((t, id) => t + (snapshotAtual(id)?.entradas.length ?? 0), 0);
  // Jogadores acompanhados: todos com conta em algum jogo, inclusive quem saiu do ranking (o número da página Jogadores).
  const comConta = new Set(CONTAS.map((c) => c.jogadorId));
  return { jogadores: jogadores.size, contas, acompanhados: comConta.size, jogos: jogos.length };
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
      <div className="wrap fcols">
        <div className="col-marca">
          <span className="logo-pe">
            <LogoIcone />
            {MARCA_CARTAO}
          </span>
          {total.jogadores > 0 ? (
            <p className="contador-br">
              {/* Cada número pelo que ele conta: contas na coleta mais recente e pessoas acompanhadas. */}
              <b>{fmt.format(total.contas)}</b> contas brasileiras nos rankings ·{" "}
              <span className="sem-quebra">
                <b>{fmt.format(total.acompanhados)}</b> jogadores acompanhados
              </span>{" "}
              <span className="sem-quebra">
                em <b>{total.jogos}</b> {total.jogos === 1 ? "jogo" : "jogos"}
              </span>
            </p>
          ) : null}
          <p className="autor-pe">
            Um projeto de <b>{MARCA.autor}</b>
          </p>
        </div>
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
          <Sanfona titulo="Fontes">
            <StatusFontes fontes={statusDasFontes()} />
            <p className="aviso-fontes">
              Dados públicos dos ladders, coletados {TEXTO_RITMO}, todos os jogos juntos. Nenhuma fonte é oficial da Microsoft ou
              da Blizzard. <Link href="/sobre">Saiba mais</Link>.
            </p>
          </Sanfona>
        </div>
        <nav aria-label="Ajuda">
          <Sanfona titulo="Ajuda">
            <ul className="links-rodape">
              <li>
                <Link href="/sobre">Como o ranking funciona</Link>
              </li>
              <li>
                <Link href="/sobre#pedidos">Incluir, corrigir ou remover um jogador</Link>
              </li>
            </ul>
          </Sanfona>
        </nav>
        <nav aria-label="Projeto">
          <Sanfona titulo="Projeto">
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
          </Sanfona>
        </nav>
      </div>
      <div className="wrap assinatura">
        <span className="sincronizar">
          {ultima ? <AtualizadoLocal iso={ultima.toISOString()} /> : null}
          <SincronizarAdmin />
        </span>
        <span className="acoes-pe">
          <InstalarApp compacto />
          <VoltarTopo />
        </span>
      </div>
    </footer>
  );
}
