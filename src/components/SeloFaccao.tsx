import { ICONES_FACCAO } from "@/lib/icones-faccao";

/** Selo da raça, deus ou civilização principal do jogador. */
export function SeloFaccao({ nome, cor, rotulo }: { nome: string; cor: string; rotulo?: string }) {
  const icone = ICONES_FACCAO[nome];
  return (
    <span className="faccao" style={{ "--cf": cor } as React.CSSProperties} title={rotulo ? `${rotulo}: ${nome}` : nome}>
      {icone ? (
        <svg className="faccao-ico" viewBox="0 0 16 16" aria-hidden="true">
          <path d={icone} fillRule="evenodd" />
        </svg>
      ) : (
        <i aria-hidden="true" />
      )}
      {nome}
    </span>
  );
}
