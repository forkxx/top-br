# Padrão das prévias de ideias visuais

Quando o Max pede sugestões de visual ("mande 20 sugestões para melhorar X"), a resposta segue este modelo,
aprovado em 30/11/2026 na rodada do GIF 1:1. Nessa etapa **não se altera o código do site**: o Max escolhe os números
e só depois algo é implementado.

## O que entregar

1. **Lista numerada e curta** na resposta da thread (1 a 20), agrupada por tema (por exemplo: leitura e layout,
   movimento e ritmo, identidade e entrega). Cada item tem um nome em negrito e uma frase.
2. **Uma recomendação** de quais números começar, em uma linha.
3. **Uma imagem por ideia** e **um painel com todas**, numa pasta nova em `/mnt/project-files/<tema>-20-ideias/`:
   - `ideia-01.png` … `ideia-20.png`
   - `painel-20-ideias.png` (grade 4 × 5 com as 20 folhas reduzidas), anexado na resposta.

## Como é cada folha (2000 px de largura)

- **Faixa de cabeçalho** em degradê verde (`#14532d` → `#4d7c2a`), 190 px de altura, com filete amarelo (`#facc15`) embaixo.
  - Número da ideia grande, em amarelo (Barlow Condensed 800, ~120 px), à esquerda.
  - Título em maiúsculas, branco (Barlow Condensed 800, ~64 px).
  - Uma frase de explicação logo abaixo (Inter 500, ~30 px), que caiba numa linha.
- **Corpo** em fundo claro (`#f4f5f2`), conforme o tipo de ideia:
  - **Visual estático:** lado a lado, **HOJE** (rótulo vermelho `#9b1c1c`) × **PROPOSTA** (rótulo verde `#14532d`),
    os dois no mesmo instante e com os mesmos dados, cada um em 880 × 880 px com sombra suave.
  - **Movimento/animação:** **3 quadros-chave** lado a lado (600 px cada), com legenda de tempo embaixo
    (ex.: "0,0 s · capa", "1,2 s · capa some", "1,6 s · lista"). Para um efeito que só existe no meio de uma troca,
    use HOJE × PROPOSTA congelados no mesmo instante da troca.
  - **Tempo/ritmo:** diagrama de barras com a linha do tempo de hoje e a proposta, com a duração de cada trecho.
  - **Legibilidade/arquivo:** comparação no tamanho real de uso (celular, prévia do WhatsApp) ou recorte ampliado.

## Regras

- **Dados reais do site** (os mesmos JSON do repositório), nunca jogadores ou números inventados. Se as fotos não
  carregarem no ambiente, use um marcador neutro (círculo com a inicial ou "?") e diga isso na resposta.
- As prévias reproduzem o desenho atual do componente (ex.: `desenhar()` do `GeradorGif.tsx`) com as variações ligadas
  por opções, para que o HOJE seja fiel ao que o site gera.
- Texto em português do Brasil, nas folhas e na resposta.
- Gerador de referência (canvas + Playwright) da rodada do GIF 1:1: `/mnt/project-files/gif-1x1-20-ideias/gerador/`.
- Quadros de movimento mostram o tempo em segundos com vírgula ("1,2 s").
