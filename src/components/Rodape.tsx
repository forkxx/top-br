import Link from "next/link";

export function Rodape() {
  return (
    <footer className="band" id="sobre">
      <div className="wrap fcols">
        <div>
          <h3>Top BR</h3>
          <p>
            Ranking da comunidade brasileira de Warcraft III, Age of Mythology, Age of Empires II e Age of Empires IV.
          </p>
        </div>
        <div>
          <h3>Fontes</h3>
          <p>
            Previstas: W3Champions, aoe4world e a API da Relic/World&apos;s Edge, ainda a verificar. Por enquanto,
            todos os dados do site são fictícios. <Link href="/sobre">Saiba mais</Link>.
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
    </footer>
  );
}
