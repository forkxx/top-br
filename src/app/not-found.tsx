import Link from "@/components/LinkIntencao";
import { Cabecalho } from "@/components/Cabecalho";
import { BuscaNaoEncontrada } from "@/components/BuscaNaoEncontrada";
import { IconeJogo } from "@/components/IconeJogo";
import { JOGOS } from "@/lib/jogos";

export default function NaoEncontrado() {
  return (
    <>
      <Cabecalho titulo="Página não encontrada" lead="O endereço não existe ou o jogador não está no ranking." />
      <main className="band">
        <div className="wrap pagina-404">
          <BuscaNaoEncontrada />
          <h2>Ou vá direto</h2>
          <div className="atalhos-404">
            {JOGOS.map((j) => (
              <Link key={j.id} className="chip" href={`/ranking/${j.id}`}>
                <IconeJogo id={j.id} />
                {j.sigla}
              </Link>
            ))}
            <Link className="chip" href="/cartoes">
              Cartões
            </Link>
          </div>
          <Link className="btn" href="/">
            Voltar para o início
          </Link>
        </div>
      </main>
    </>
  );
}
