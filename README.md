# Top BR

Site com o ranking dos melhores jogadores brasileiros de RTS: Warcraft III, Age of Mythology, Age of Empires II e Age of Empires IV. Mostra posição, ELO, variações de posição e de ELO (24 horas, 7 dias e 30 dias) e gera cartões em PNG para feed e stories.

> **Atenção:** por enquanto todos os dados são fictícios. Nenhum nick, ELO ou partida corresponde a um jogador real. As fontes reais (W3Champions, aoe4world, API da Relic/World's Edge) ainda precisam ser verificadas.

## Rodando localmente

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # build de produção
npm run lint
```

Requer Node.js 20 ou mais recente. O build gera o site estático em `out/`.

## Publicação no GitHub Pages

O workflow `.github/workflows/pages.yml` roda lint e build em todo pull request e, a cada push no `main`, publica `out/` no GitHub Pages. Em Settings > Pages, a fonte precisa estar como **GitHub Actions**. Como o site fica em `https://<usuário>.github.io/top-br/`, o workflow define `NEXT_PUBLIC_BASE_PATH=/top-br`. Para testar localmente com o mesmo caminho:

```bash
NEXT_PUBLIC_BASE_PATH=/top-br npm run build
```

## Páginas

| Rota | O que mostra |
| --- | --- |
| `/` | Top 5 de cada jogo e a pauta da semana (maior alta, maior queda, mais ELO, estreante) |
| `/ranking/[jogo]` | Ranking brasileiro do jogo, variações de 7 dias (`wc3`, `aom`, `aoe2`, `aoe4`) |
| `/ranking/[jogo]/[periodo]` | O mesmo ranking com período `24h`, `7d` ou `30d` |
| `/jogador/[slug]` | Perfil: ELO, posição BR e mundial, melhor posição, pico, gráfico de 30 dias e últimas partidas em cada jogo |
| `/jogadores` | Lista de todos os jogadores acompanhados |
| `/cartoes` | Estúdio de cartões: escolhe jogo, período e modelo, baixa o PNG e copia a legenda |
| `/cartoes/imagem/[jogo]/[periodo]/[modelo]/[formato].png` | O PNG do cartão (`top10`, `subiu`, `caiu`, `lider`; `feed` 1080×1080 ou `stories` 1080×1920) |
| `/sobre` | Como o ranking funciona, fontes previstas e regra de nacionalidade |

## Estrutura

```
src/
  app/                  rotas (Next.js App Router)
  components/           cabeçalho, tabela, destaques, gráfico, estúdio de cartões
  lib/
    tipos.ts            modelo de dados: Jogo, Jogador, Conta, Snapshot, Entrada do ranking
    jogos.ts            os quatro jogos e os períodos
    dados-ficticios.ts  gerador determinístico dos dados de exemplo
    ranking.ts          ranking e variações calculados a partir dos snapshots
    cartoes.tsx         layout dos cartões (ImageResponse) e legendas
assets/fonts/           fontes usadas nos PNGs (Barlow Condensed e Inter, licença OFL)
```

As variações seguem a documentação inicial: variação de posição = posição anterior − posição atual (positivo = subiu), variação de ELO = ELO atual − ELO anterior, sempre contra o snapshot mais próximo do início da janela. Para ligar uma fonte real, basta trocar `dados-ficticios.ts` por um adaptador por jogo que produza os mesmos `Snapshot`s.

## Stack

Next.js 16 (App Router, export estático), React 19 e TypeScript, sem banco por enquanto. Todas as páginas e cartões são gerados no build, então o site roda em qualquer hospedagem estática.
