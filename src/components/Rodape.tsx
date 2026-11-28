import Link from "next/link";
import { JOGOS } from "@/lib/jogos";
import { MARCA } from "@/lib/marca";

export function Rodape() {
  return (
    <footer className="band" id="sobre">
      <div className="wrap fcols">
        <div>
          <h3>{MARCA.site}</h3>
          <p>
            Ranking da comunidade brasileira de Warcraft III, Age of Mythology, Age of Empires II e Age of Empires IV.
          </p>
        </div>
        <div>
          <h3>Fonte dos dados</h3>
          <ul className="fontes">
            {JOGOS.map((j) => (
              <li key={j.id}>
                <span className="chip-jogo" style={{ background: j.cor, color: j.corTexto }}>
                  {j.sigla}
                </span>{" "}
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
          <i aria-hidden="true">▲</i>
          {MARCA.site.toUpperCase()}
        </span>
        <span>
          Um projeto de <b>{MARCA.autor}</b> · cobertura de RTS brasileiro
        </span>
      </div>
    </footer>
  );
}
