import { EsqueletoLinhas } from "@/components/Esqueleto";

export default function Carregando() {
  return (
    <main className="band" role="status" aria-label="Carregando o perfil">
      <div className="wrap">
        <i className="esq esq-titulo" aria-hidden="true" />
        <div className="esq esq-grafico" aria-hidden="true" />
        <EsqueletoLinhas linhas={6} />
      </div>
    </main>
  );
}
