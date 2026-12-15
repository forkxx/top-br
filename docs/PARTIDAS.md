# Partidas e confrontos (nêmesis)

`scripts/partidas.ts` roda na coleta agendada, logo depois dos rankings, sempre que sai um snapshot novo
(passo "Coletar partidas" em `.github/workflows/coleta.yml`; se falhar, a coleta segue). Ele grava
`dados/partidas/<jogo>.json` com as partidas 1v1 das contas brasileiras: início, adversário (nick e país)
e ELO ganho ou perdido em cada uma. Formato em `src/lib/formato-partidas.ts`.

Daí saem:

- a seção **Confrontos** do perfil (`src/components/Confrontos.tsx`): contra quem o jogador mais ganhou e
  mais perdeu ELO em 24 horas, 48 horas, 7 dias, 30 dias, 1 ano e todo o histórico guardado;
- os cartões **Nêmesis BR** e **Nêmesis internacional** (`src/lib/cartao-nemesis.tsx`, `/cartoes/nemesis/<jogo>/<br|int>-<feed|stories|horizontal>-<7d|30d>.png`):
  para cada brasileiro do ranking, o adversário brasileiro (ou estrangeiro) que mais tirou ELO dele no período.

No perfil, os confrontos têm o filtro Todos / Brasil / Internacional (país do adversário na fonte; sem país conta como internacional).

## O que cada fonte permite

| Jogo | Fonte | Histórico |
| --- | --- | --- |
| WC3 | W3Champions `/api/matches/search` | Todas as temporadas. A busca para trás lê uma temporada inteira por vez, aos poucos (220 chamadas por execução), até a primeira. Partidas com MMR oculto (conta não calibrada) ficam de fora. |
| AoE4 | aoe4world `/api/v0/players/:id/games` | Até 1 ano para trás (as regras de uso do aoe4world pedem para não varrer o histórico inteiro). |
| AoE2, AoM | World's Edge `getRecentMatchHistory` | Só as partidas recentes de cada conta: o histórico vale desde a primeira leitura (14/12/2026). O tipo de partida do 1v1 ranqueado é calibrado pela própria coleta (V/D e ELO do membro batendo com o ranking). |
| SC2 | ladder da CBSC2 | Não informa partidas: sem confrontos. |

Só são consultadas as contas que jogaram desde a última leitura (vitórias + derrotas mudaram; no WC3
também a cada 2 dias), com limite de chamadas por jogo e por execução. Quem fica de fora entra na seguinte.

Quando o histórico guardado começa depois do início de um período, o perfil avisa ("histórico guardado desde ...").

Teste local sem rede: `PARTIDAS_PAUSA=0 node --experimental-strip-types --import <stub-de-fetch> scripts/partidas.ts`.
