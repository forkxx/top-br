/** Selo da raça, deus ou civilização principal do jogador. */
export function SeloFaccao({ nome, cor, rotulo }: { nome: string; cor: string; rotulo?: string }) {
  return (
    <span className="faccao" style={{ "--cf": cor } as React.CSSProperties} title={rotulo ? `${rotulo}: ${nome}` : nome}>
      <i aria-hidden="true" />
      {nome}
    </span>
  );
}
