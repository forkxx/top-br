# Escopo: sessão de win rate

Versão 1, 07/12/2026. Não altera código do site; é o plano para decidir antes de implementar.

## Leitura adotada

"Sessão de win rate" = uma área nova do site, por jogo, com **taxa de vitória** em dois recortes:

1. **Facções (o "meta")**: deuses do AoM, civilizações do AoE2 e AoE4, raças do WC3. Taxa de vitória,
   taxa de escolha e confrontos (A × B), com "melhores da semana / do mês". É a conversa de 03/12, já
   pesquisada no relatório [Matchups e facções: fontes e plano de publicação](https://claude.ai/artifact/HaG49XgW5tvKTYZTFzv4UU).
2. **Jogadores BR (variante)**: aproveitamento dos brasileiros do ranking por período (24 h, 7 e 30 dias).
   Hoje o site já tem o cartão "Quem mais vence" (`src/lib/cartao-vitorias.tsx`), mas só com o acumulado
   da temporada (WC3, AoE4) ou do ladder inteiro (AoM, AoE2). A variante leva esse cartão para períodos.

Os dois recortes cabem na mesma sessão. Se Max pensava só em um deles, a fase correspondente é descartada
(ver Perguntas em aberto).

## Objetivo

Dar a Max números de taxa de vitória prontos para postar: "a facção mais forte da semana", "o confronto
mais desequilibrado", "o brasileiro que mais venceu no mês", com fonte citada e período claro no cartão.

## Jogos e fontes

Situação de cada fonte. "Conferido hoje" = chamada feita em 07/12/2026 pelo leitor de páginas (o
terminal deste ambiente não acessa os sites; a coleta no GitHub Actions acessa).

| Jogo | Fonte | Estado | O que dá | Período |
|---|---|---|---|---|
| AoE4 | aoe4world `/api/v0/stats/rm_solo/civilizations` e `/matchups` | **Conferido hoje**: responde; patch "12182,12260,12303"; traz `win_rate`, `pick_rate`, `games_count` | Civ e civ × civ, filtro por `rank_level` e faixa de rating | Acumulado do patch |
| WC3 | W3Champions `/api/w3c-stats/map-race-wins` | **Conferido hoje**: responde; chaves de patch "1.32.5" e "All"; só `mmrRange` 0 visível | Matriz raça × raça (ids numéricos 0, 1, 2, 4, 8), por mapa e geral | Acumulado ("All") |
| WC3 | W3Champions `heroes-played`, `heroes-winrate`, `matchup-lengths` | Visto em 03/12, não reconferido | Heróis, combinações, duração | Acumulado |
| AoM | aomstats.io, arquivo semanal (CSV por partida) | Página lida em 03/12; lista de arquivos não acessada | Deus, vitória, elo, mapa, data | Partidas datadas, sai aos domingos |
| AoM, AoE2 | World's Edge `getRecentMatchHistory` (já usado no site) | Funciona na coleta atual | Partidas recentes das contas BR com civ/deus e resultado | Partidas datadas, só BR |
| AoE2 | aoestats.io | **Não verificado**: não respondeu nem em 03/12 nem hoje | A confirmar | A confirmar |
| AoE2 | aoe2-guide `ranked_data.json` | Em 03/12 estava parado desde 03/10/2026 | Civ por elo | Desatualizado |
| Todos | Snapshots e histórico do próprio site | **Conferido hoje no repositório** | Vitórias e derrotas de cada BR a cada coleta (`dados/snapshots/`, 35 dias) e um ponto por dia (`dados/historico/`, desde 01/11/2026) | Dá 24 h, 7 e 30 dias por diferença |

Observação do WC3: o mesmo par de raças tinha 471.772 jogos em 03/12 e 472.060 hoje, só +288 em quatro
dias. O número cresce, mas devagar demais para o volume do W3Champions. Antes de prometer "semana" no WC3,
é preciso conferir com fotos diárias se essa rota é atualizada de forma contínua e mapear os ids das raças
pelo código aberto deles.

Fora do escopo inicial: SC2 (fonte SC2 Pulse existe, mas o jogo não está entre os iniciais) e AoE2 até
haver fonte confirmada.

## Métricas

**Facções**
- Taxa de vitória = vitórias ÷ jogos, com o número de jogos ao lado.
- Taxa de escolha (AoE4, AoM).
- Confronto A × B: taxa de A contra B.
- Variação da taxa entre períodos (pontos percentuais, verde/vermelho).
- Recortes de nível: geral e alto nível (Conquistador no AoE4, 1600+ no AoM).

**Jogadores BR**
- Aproveitamento no período = Δvitórias ÷ (Δvitórias + Δderrotas) entre duas fotos.
- Partidas no período (reaproveita "Quem mais joga").
- Facção mais usada pelos BR no período (AoM e AoE2 pelas partidas recentes).

**Amostra mínima** (sugestão, a calibrar com os dados reais): facção 200 jogos, confronto 100 jogos;
jogador 10 partidas em 24 h, 20 em 7 dias, 40 em 30 dias. Abaixo disso o item não entra no cartão.

## Períodos 24 h, 7 e 30 dias

Nenhuma fonte de facção entrega "últimos 7 dias" pronto. O cálculo é por diferença de fotos:

- **Facções**: uma foto por dia dos acumulados; período = hoje menos a foto de 1, 7 ou 30 dias atrás.
  Na troca de patch (AoE4) o acumulado zera; o período recomeça e o cartão diz "desde o patch X".
  AoM sai direto das partidas datadas do arquivo semanal (atraso de até 7 dias).
- **Jogadores BR**: já há dado. 24 h pelos snapshots, 7 e 30 dias pelo histórico diário. Cuidado na
  virada de temporada do WC3 e AoE4: V/D zeram e a diferença fica negativa; esses dias são descartados.
- Disponibilidade: facções têm "semana" 7 dias depois de a coleta começar e "mês" 30 dias depois; até lá,
  o cartão usa o acumulado do patch com esse rótulo. Jogadores BR têm 7 e 30 dias desde já.

## Formatos para redes

Todos em feed (1080 × 1350), stories (1080 × 1920) e horizontal, no padrão dos cartões atuais.

| Nº | Formato | Recorte | Dado | Quando |
|---|---|---|---|---|
| 1 | Facções mais fortes (top 5 por taxa) | Facção | Fonte | Dia 1 (rótulo "patch") |
| 2 | Mais fortes da semana / do mês | Facção | Fotos diárias | 7 / 30 dias |
| 3 | Mais escolhidas | Facção | AoE4, AoM | Dia 1 no AoE4 |
| 4 | Quem subiu e quem caiu | Facção | Fotos diárias | 14 dias |
| 5 | Confrontos mais desequilibrados (5 "A × B") | Facção | Matchups | Dia 1 |
| 6 | Matriz de raças do WC3 (4 × 4 colorida) | Facção | map-race-wins | Dia 1 |
| 7 | Meta no alto nível × geral | Facção | AoE4, AoM | Dia 1 no AoE4 |
| 8 | O que os brasileiros jogam | BR | Site | Já |
| 9 | Quem mais vence 24 h / 7 dias / 30 dias | BR | Snapshots e histórico | Já |
| 10 | Vídeo "corrida do meta" (barras trocando de posição no mês) | Facção | Fotos diárias, gerador MP4 | 30 dias |

O formato 9 reaproveita o desenho de "Quem mais vence" com um seletor de período. Os formatos 1 a 4 e 7
reaproveitam a lista com ícone de facção (`icones-faccao-cartao.ts`) e a variação verde/vermelha
(`cartoes-variacao.tsx`). Os formatos 5 e 6 pedem desenho novo.

**Página**: aba "Win rate" (ou "Meta") em cada jogo, `/ranking/<jogo>/win-rate`, com seletor
24 h / 7 dias / 30 dias / patch, nível (todos ou alto) e a fonte citada com link.

## Coleta separada e diária

Para não mexer na coleta do ranking (a cada 3 h, minutos 17 e 47):

- Workflow próprio `coleta-meta.yml`, uma vez por dia (sugestão 06:40 de Brasília) e com botão manual,
  no mesmo grupo de concorrência `coleta` e gravando com `scripts/gravar-dados.sh`.
- Script `scripts/coletar-meta.ts` com uma fonte por jogo em `scripts/fontes/meta-*.ts`, usando
  `scripts/lib/http.ts` (User-Agent do projeto, ETag, pausas).
- Arquivos `dados/meta/<jogo>/AAAA-MM-DD.json` só com números (`[facção, vitórias, jogos]` e
  `[facção, adversária, vitórias, jogos]`), cerca de 30 KB por jogo por dia; fotos com mais de 90 dias
  viram resumo mensal.
- Volume estimado: AoE4 ~12 chamadas, WC3 ~3, AoM 1 arquivo por semana. Menos de 1 minuto por dia.
- O win rate dos jogadores BR não precisa de coleta nova: sai dos snapshots e do histórico no build.

## Riscos

- **Fontes de fãs, sem contrato**: rotas podem mudar ou sair do ar. A coleta separada isola o ranking.
- **WC3**: recorte por patch parado em 1.32.5 e crescimento lento do "All" (ver acima). Pode ficar só com
  a matriz acumulada (formato 6).
- **aomstats**: termos permitem a estatística deles só para uso não comercial, com crédito e link, e
  proíbem raspar páginas. Se os posts forem monetizados, calcular a partir do arquivo de partidas e
  perguntar a eles.
- **aoe4world**: pede User-Agent identificado e contato para projetos comunitários.
- **AoE2 sem fonte de facção confirmada.**
- **Amostra pequena**: facções raras e jogadores que jogaram pouco; resolvido com amostra mínima.
- **AoM e AoE2 jogadores**: V/D vêm do ladder inteiro; a diferença entre fotos funciona, mas só se a
  conta for coletada em todas as coletas (contas fora do top 5.000 do AoE2 podem ter buracos).
- **Virada de temporada** (WC3, AoE4) zera V/D dos jogadores; tratar como recomeço.

## Fases

1. **Jogadores BR por período** (sem fonte nova): `src/lib/win-rate.ts` calculando 24 h / 7 / 30 dias a
   partir de snapshots e histórico; cartão 9 e a seção na página. Prévias no padrão `docs/PREVIAS.md`.
2. **Coleta diária de facções, AoE4 + WC3**: workflow, script, arquivos; cartões 1, 3, 5, 6 e 7 com
   rótulo "acumulado do patch".
3. **Períodos de facção**: depois de 7 dias de fotos, cartão 2; com 14, o 4; com 30, o vídeo 10. Conferir
   nos primeiros 2 ou 3 dias se o WC3 cresce de verdade.
4. **AoM** pelo arquivo semanal do aomstats, depois de resolver os termos.
5. **AoE2** quando houver fonte confirmada (testar aoestats pela própria coleta do Actions).

## Perguntas em aberto para Max

1. A sessão é de **facções**, de **jogadores BR** ou das **duas**? (Este escopo assume as duas.)
2. Os posts são monetizados ou patrocinados? Isso decide se dá para usar a estatística pronta do aomstats.
3. Nome da aba: "Win rate", "Meta" ou "Taxa de vitória"?
4. Recorte de nível padrão nos cartões de facção: geral ou alto nível?
5. Mínimos de partidas para jogadores por período: os sugeridos (10 / 20 / 40) servem?
6. Entra SC2 já na fase 2, já que a fonte existe?

## Recomendação

Começar pela **fase 1 (jogadores BR por período)**: usa só dados que o site já guarda, entrega 7 e 30
dias desde o primeiro dia e é a mais ligada ao foco do site (os brasileiros). Em paralelo, ligar a
**coleta diária de AoE4 e WC3** (fase 2), porque os cartões de semana e mês de facção só existem 7 e 30
dias depois de a coleta começar; quanto antes ela rodar, antes saem.

## Fontes

- [aoe4world: civilizações RM solo](https://aoe4world.com/api/v0/stats/rm_solo/civilizations) (conferido 07/12/2026)
- [W3Champions: map-race-wins](https://website-backend.w3champions.com/api/w3c-stats/map-race-wins) (conferido 07/12/2026)
- [aomstats.io: arquivos](https://aomstats.io/api) e [termos](https://aomstats.io/terms) (03/12/2026)
- [aoe2-guide: dados abertos](https://aoe2-guide.vercel.app/data) (03/12/2026)
- aoestats.io: sem resposta em 03/12 e 07/12/2026
- Relatório anterior: [Matchups e facções: fontes e plano de publicação](https://claude.ai/artifact/HaG49XgW5tvKTYZTFzv4UU)
