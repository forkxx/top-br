import Link from "next/link";
import { JOGOS } from "@/lib/jogos";
import { COLETA_MANUAL_URL, MARCA, MARCA_CARTAO } from "@/lib/marca";
import { dataDaColeta } from "@/lib/ranking";
import { AtualizadoHa } from "./AtualizadoHa";
import { ChipJogo } from "./ChipJogo";
import { LogoIcone } from "./LogoIcone";

export function Rodape() {
  const ultima = JOGOS.map((j) => dataDaColeta(j.id))
    .filter((d): d is Date => d !== null)
    .sort((a, b) => b.getTime() - a.getTime())[0];
  return (
    <footer className="band" id="sobre">
      <div className="wrap fcols">
        <div>
          <h3>{MARCA.site}</h3>
          <p>
            Ranking da comunidade brasileira de Warcraft III, Age of Mythology, Age of Empires II, Age of Empires IV e StarCraft II.
          </p>
        </div>
        <div>
          <h3>Fonte dos dados</h3>
          <ul className="fontes">
            {JOGOS.map((j) => (
              <li key={j.id}>
<ChipJogo jogo={j} comCor />{" "}
                {j.fonte}
              </li>
            ))}
          </ul>
          <p>
            Dados públicos dos ladders, coletados a cada 6 horas. Nenhuma fonte é oficial da Microsoft ou da
            Blizzard.{" "}
            <Link href="/sobre">Saiba mais</Link>.
          </p>
        </div>
        <div>
          <h3>Seu nome aqui?</h3>
          <p>
            Jogador brasileiro fora da lista ou quer sair dela? Os pedidos de inclusão, correção e remoção vão chegar
            em breve. <Link href="/sobre#pedidos">Como vai funcionar</Link>.
          </p>
        </div>
      </div>
      <div className="wrap assinatura">
        <span className="logo-pe">
          <LogoIcone />
          {MARCA_CARTAO}
        </span>
        <span>
          Um projeto de <b>{MARCA.autor}</b> · cobertura de RTS brasileiro
        </span>
        <span className="sincronizar">
          {ultima ? <AtualizadoHa iso={ultima.toISOString()} /> : null}
          <a
            href={COLETA_MANUAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Abre o GitHub Actions: clique em Run workflow para coletar todos os jogos e republicar o site. Só funciona para quem administra o repositório."
          >
            Sincronizar agora ↗
          </a>
          <small>só administradores · leva uns 5 min</small>
        </span>
      </div>
    </footer>
  );
}
