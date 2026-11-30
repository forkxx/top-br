import Link from "@/components/LinkIntencao";
import { Cabecalho } from "@/components/Cabecalho";

export default function NaoEncontrado() {
  return (
    <>
      <Cabecalho titulo="Página não encontrada" lead="O endereço não existe ou o jogador não está no ranking." />
      <main className="band">
        <div className="wrap">
          <Link className="btn" href="/">
            Voltar para o início
          </Link>
        </div>
      </main>
    </>
  );
}
