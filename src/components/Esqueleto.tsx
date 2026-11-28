/** Blocos de carregamento no lugar do conteúdo, para a página não pular. */
export function EsqueletoLinhas({ linhas = 8 }: { linhas?: number }) {
  return (
    <div className="esq-lista" aria-hidden="true">
      {Array.from({ length: linhas }, (_, i) => (
        <div className="esq-linha" key={i}>
          <i className="esq esq-pos" />
          <i className="esq esq-av" />
          <i className="esq esq-nome" />
          <i className="esq esq-spark" />
          <i className="esq esq-num" />
        </div>
      ))}
    </div>
  );
}

export function EsqueletoRanking() {
  return (
    <div role="status" aria-label="Carregando o ranking">
      <div className="podio podio-esq" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div className="degrau esq-bloco" key={i}>
            <i className="esq esq-av grande" />
            <i className="esq esq-nome" />
            <i className="esq esq-num" />
          </div>
        ))}
      </div>
      <EsqueletoLinhas linhas={10} />
    </div>
  );
}
