# Escopo: sessão de win rate (metagame das facções)

Versão 2, 07/12/2026. Não altera código do site; é o plano para decidir antes de implementar.

## Objetivo

Coletar e mostrar o **metagame de cada jogo**: quais facções mais ganham e quais mais perdem, em todos os
jogos do site, nas janelas **24 h, 7 dias, 30 dias e temporada**. O material vai para o site, para
cartões de redes e, mais adiante, para **vídeos monetizados**.

Facção = deus maior no AoM, civilização no AoE2 e AoE4, raça no WC3 (e no SC2, se entrar).

Fica fora desta versão: win rate de jogadores BR. O site já tem o cartão "Quem mais vence" e pode ganhar
períodos depois, mas não é o foco desta sessão.

## Uso comercial: o que muda

Sim, monetizar muda a escolha das fontes. Há duas camadas de regra:

1. **A dona do jogo** (marcas, ícones, nomes, imagens do jogo).
2. **Quem calcula e publica a estatística** (sites de fãs com termos próprios).

Resumo abaixo, conferido nos textos de 07/12/2026. Não é parecer jurídico: os números em si (vitórias e
jogos) são fatos, mas os termos de cada site valem para quem usa o serviço deles.

### Donas dos jogos

| Jogos | Regra | Vídeo monetizado no YouTube | Condições |
|---|---|---|---|
| AoE2, AoE4, AoM (Microsoft) | [Game Content Usage Rules](https://www.xbox.com/developers/rules) | **Liberado** (anúncios do programa de parceiros) | Não vender o vídeo nem pôr atrás de assinatura; não usar o conteúdo do jogo para promover empreendimento comercial sem permissão; não sugerir que é oficial; não usar os logotipos dos jogos como logo próprio; aviso visível de que o jogo é © Microsoft, que o material foi feito sob as Game Content Usage Rules e que não é endossado nem afiliado à Microsoft |
| WC3, SC2 (Blizzard) | [Blizzard Video Policy](https://www.blizzard.com/en-us/legal/dd76b654-f2c4-4aaa-ba49-ca3122de2376/blizzard-video-policy) | **Liberado** só pelos programas de parceiros (YouTube citado) | Uso em geral não comercial; não cobrar para assistir; patrocínio no máximo 10 s por vídeo, com "Sponsored By"; dúvidas e licença em community-videos@blizzard.com |

Patrocínio e apoio por assinatura (Patreon, membros) não estão cobertos de forma clara por nenhuma das
duas; ficam como pergunta para quando acontecerem.

### Fontes de estatística

| Fonte | Jogo | O que dizem | Situação para vídeo monetizado |
|---|---|---|---|
| [aomstats.io](https://aomstats.io/terms) (estatísticas do site) | AoM | "Pode citar e compartilhar para fins não comerciais, com crédito" | **Exige permissão.** Contato só pelo Discord deles |
| aomstats.io (arquivos semanais de partidas) | AoM | Crédito com link onde o dado aparecer; baixar só quando o checksum mudar; apagar perfis ocultos. Não falam de uso comercial | **Zona cinza.** Calcular nós mesmos a partir dos arquivos, sempre com crédito, e pedir confirmação no Discord |
| [aoe4world](https://aoe4world.com/api) | AoE4 | Sem licença nem termos; "uso responsável"; User-Agent com contato; para casos específicos, falar no Discord. Projeto de fãs, sem fins lucrativos | **Pedir permissão** antes do primeiro vídeo monetizado. Site e posts sem monetização: uso com crédito |
| W3Champions | WC3 | Sem licença no repositório e sem termos publicados para a API | **Pedir permissão** (Discord da W3Champions). Até lá, só site e posts sem monetização |
| [aoe2-guide](https://aoe2-guide.vercel.app/data) | AoE2 | "As estatísticas de partidas são fatos, livres para usar"; nomes e ícones da Microsoft sob as Game Content Usage Rules | **Liberada**, com crédito. Falta confirmar se está atualizada (em 03/12 o arquivo era de 03/10; a página diz que atualiza todo dia) |
| aoestats.io | AoE2 | Não respondeu em 03/12 nem hoje | **Não verificada** |
| World's Edge (API da comunidade da Microsoft, já usada pelo site) | AoE2, AoM, AoE4 | Sem documentação nem termos públicos | Dado de primeira mão. **Alternativa independente**: calcular o meta a partir das partidas, sem depender de site de fã. Custa muitas chamadas |
| SC2 Pulse | SC2 | Termos não conferidos nesta versão | A verificar, se o SC2 entrar |

### O que fazer na prática

- **Já liberado:** site, cartões e posts sem monetização, com crédito e link da fonte em todo cartão.
  Nos vídeos, o aviso da Microsoft (AoE) e as regras da Blizzard (WC3).
- **Antes do primeiro vídeo monetizado:** mensagem no Discord de aoe4world, W3Champions e aomstats
  explicando o uso (vídeos com anúncio do YouTube, crédito e link em todo vídeo) e guardar a resposta.
  Rascunho dessas mensagens pode ser feito quando Max quiser.
- **Se alguém negar:** para AoE2, AoM e AoE4, calcular a partir das partidas da World's Edge (amostra das
  contas do topo do ranking, ver Fases). Para WC3, a alternativa seria a API de partidas da própria
  W3Champions, que tem o mesmo dono; sem permissão, o WC3 fica fora dos vídeos.

## Fontes por jogo

"Conferido hoje" = chamada feita em 07/12/2026 pelo leitor de páginas (o terminal deste ambiente não
acessa os sites; a coleta no GitHub Actions acessa).

| Jogo | Fonte principal | Estado | O que dá |
|---|---|---|---|
| AoE4 | aoe4world `/api/v0/stats/rm_solo/civilizations` e `/matchups` | **Conferido hoje**: patch "12182,12260,12303", com `win_rate`, `pick_rate`, `games_count` | Civ e civ × civ; filtro por nível (`rank_level`) e faixa de rating; acumulado do patch |
| WC3 | W3Champions `/api/w3c-stats/map-race-wins` | **Conferido hoje**: chaves "1.32.5" e "All"; só `mmrRange` 0 | Matriz raça × raça por mapa e geral; acumulado |
| AoM | aomstats.io, arquivo semanal | Página lida em 03/12 e hoje; arquivos não baixados | Uma linha por jogador por partida: deus, vitória, elo, mapa, patch, data |
| AoE2 | aoe2-guide `ranked_data.json` (ou aoestats, se responder) | Página lida hoje; data do arquivo a conferir | Civ por elo, patch e mapa; matriz 1v1 |
| SC2 | SC2 Pulse `/api/stats/balance-reports` | Visto em 03/12 | Raça × raça por liga e temporada |

Alerta do WC3: o mesmo par de raças tinha 471.772 jogos em 03/12 e 472.060 hoje, só +288 em quatro dias,
pouco para o volume da W3Champions. Antes de prometer 24 h e 7 dias no WC3, conferir com fotos diárias se a
rota é atualizada de forma contínua.

## Métricas

- **Taxa de vitória** = vitórias ÷ jogos, sempre com o número de jogos ao lado.
- **Mais ganham / mais perdem**: top 5 e bottom 5 por taxa de vitória.
- **Taxa de escolha** (onde a fonte dá).
- **Confrontos A × B**: os mais desequilibrados.
- **Variação** da taxa entre janelas (pontos percentuais, verde e vermelho).
- **Nível**: geral e alto nível (Conquistador no AoE4, 1600+ no AoM, faixa equivalente no AoE2).
- **Amostra mínima** (a calibrar): 200 jogos por facção na janela e 100 por confronto. Na janela de 24 h,
  facções raras não vão atingir; o cartão mostra só as que atingem e diz quantas ficaram de fora.

## Janelas: 24 h, 7 dias, 30 dias e temporada

Nenhuma fonte entrega janelas prontas. O cálculo é por **diferença de fotos diárias** dos acumulados:
janela = foto de hoje menos a foto de 1, 7 ou 30 dias atrás.

- **AoE4 e SC2**: acumulado do patch ou da temporada; na troca de patch o contador zera e a janela recomeça
  ("desde o patch X").
- **WC3**: acumulado geral ("All"); diferença de fotos, se a rota crescer todo dia.
- **AoM**: partidas com data no arquivo semanal; 7, 30 dias e temporada saem direto, mas com atraso de até
  7 dias. **24 h não dá** pelo arquivo; só calculando das partidas da World's Edge.
- **AoE2**: depende da fonte; se o aoe2-guide atualizar todo dia, diferença de fotos.
- **Temporada**: soma das fotos desde o início da temporada. Se a coleta começar no meio dela, a
  "temporada" fica "desde DD/MM" até a próxima virada. AoE4 tem temporada (hoje a 15); WC3, AoE2 e AoM usam
  o patch como marco, a definir com Max.
- **Quando cada janela fica disponível**: 24 h no dia seguinte ao início da coleta, 7 dias depois de uma
  semana, 30 dias depois de um mês. Até lá, os cartões usam o acumulado do patch, com esse rótulo.

## Formatos para redes

Feed (1080 × 1350), stories (1080 × 1920) e horizontal, como os cartões atuais.

| Nº | Formato | Quando tem dado |
|---|---|---|
| 1 | Facções que mais ganham (top 5) | Dia 1 (acumulado do patch) |
| 2 | Facções que mais perdem (bottom 5) | Dia 1 |
| 3 | Mais ganham e mais perdem nas 24 h, 7 dias, 30 dias e temporada | Conforme a janela fica disponível |
| 4 | Quem subiu e quem caiu (variação semanal) | 14 dias |
| 5 | Confrontos mais desequilibrados (5 "A × B") | Dia 1 (AoE4, WC3, SC2) |
| 6 | Matriz de raças do WC3 (4 × 4 colorida) | Dia 1 |
| 7 | Meta no alto nível × geral | Dia 1 no AoE4 |
| 8 | Mais escolhidas | Dia 1 no AoE4 |
| 9 | Resumo de todos os jogos (a facção mais forte de cada um) | Dia 1 |
| 10 | Vídeo "corrida do meta" (barras trocando de posição no mês, no gerador de MP4) | 30 dias |

Todo cartão e vídeo leva a fonte com crédito e, nos vídeos, o aviso da Microsoft ou o respeito às regras da
Blizzard. Reaproveita a lista com ícone de facção (`icones-faccao-cartao.ts`), a variação verde e vermelha
(`cartoes-variacao.tsx`) e o gerador de MP4; os formatos 5 e 6 pedem desenho novo.

**Página**: aba "Meta" em cada jogo, `/ranking/<jogo>/meta`, com seletor 24 h / 7 dias / 30 dias /
temporada, nível e fonte citada com link.

## Coleta separada e diária

Sem tocar na coleta do ranking (a cada 3 h, minutos 17 e 47):

- Workflow próprio `coleta-meta.yml`, uma vez por dia (sugestão 06:40 de Brasília) e com botão manual, no
  mesmo grupo de concorrência `coleta`, gravando com `scripts/gravar-dados.sh`.
- `scripts/coletar-meta.ts` com uma fonte por jogo em `scripts/fontes/meta-*.ts`, usando
  `scripts/lib/http.ts` (User-Agent do projeto com contato, ETag, pausas).
- Arquivos `dados/meta/<jogo>/AAAA-MM-DD.json` só com números (`[facção, vitórias, jogos]` e
  `[facção, adversária, vitórias, jogos]`), cerca de 30 KB por jogo por dia; fotos com mais de 90 dias viram
  resumo mensal.
- Volume: AoE4 ~12 chamadas, WC3 ~3, SC2 2 a 4, AoE2 1 arquivo, AoM 1 arquivo por semana. Menos de 1 minuto.
- O cálculo das janelas fica no build (`src/lib/meta.ts`).
- Alternativa World's Edge (se precisar): partidas recentes das ~2.000 primeiras contas de cada jogo,
  removendo partidas repetidas. São milhares de chamadas por dia; precisa de teste de volume antes.

## Riscos

- **Permissão para monetizar**: aoe4world, W3Champions e aomstats não dão licença por escrito. Sem resposta,
  os vídeos monetizados ficam só com a fonte liberada ou com cálculo próprio.
- **Fontes de fãs sem contrato**: rotas podem mudar ou sair do ar. A coleta separada isola o ranking.
- **WC3**: recorte por patch parado em 1.32.5 e crescimento lento do "All".
- **AoE2**: fonte liberada com data a confirmar; aoestats não responde.
- **AoM 24 h**: o arquivo semanal não dá; só com cálculo próprio.
- **Amostra pequena** em 24 h e em alto nível.
- **Troca de patch e de temporada** zera acumulados; o cartão precisa dizer "desde".

## Fases

1. **Coleta diária AoE4 + WC3** e página "Meta" com acumulado do patch; cartões 1, 2, 5, 6, 7, 8 e 9.
   Nos 2 ou 3 primeiros dias, conferir se o WC3 cresce todo dia.
2. **Janelas**: 24 h no dia seguinte, 7 dias, 30 dias e temporada conforme as fotos acumulam; cartões 3, 4
   e o vídeo 10.
3. **AoE2** pelo aoe2-guide (se estiver em dia) e **AoM** pelos arquivos semanais.
4. **SC2**, se Max quiser.
5. **Permissões** em paralelo, antes do primeiro vídeo monetizado; se negadas, cálculo próprio pela
   World's Edge para os jogos da Microsoft.

## Perguntas em aberto para Max

1. Os vídeos vão ter patrocinador ou apoio por assinatura além dos anúncios do YouTube? (Muda as regras da
   Microsoft e da Blizzard.)
2. Posso preparar as mensagens de pedido de permissão para aoe4world, W3Champions e aomstats? Elas saem do
   seu nome ou da conta do projeto.
3. "Temporada" no WC3, AoE2 e AoM: usar o patch atual como marco?
4. SC2 entra já?
5. Nível padrão nos cartões: geral ou alto nível?
6. Nome da aba: "Meta", "Win rate" ou "Taxa de vitória"?

## Recomendação

Começar já pela **coleta diária de AoE4 e WC3** (fase 1): as fontes respondem, cobrem os dois jogos com
mais dado pronto, e cada dia sem coleta atrasa os cartões de 7 e 30 dias. Ao mesmo tempo, mandar os
pedidos de permissão; o site e os posts sem monetização não dependem deles.

## Fontes consultadas

- [Microsoft: Game Content Usage Rules](https://www.xbox.com/developers/rules) (07/12/2026)
- [Blizzard Video Policy](https://www.blizzard.com/en-us/legal/dd76b654-f2c4-4aaa-ba49-ca3122de2376/blizzard-video-policy) (07/12/2026)
- [aomstats: termos](https://aomstats.io/terms) e [arquivos](https://aomstats.io/api) (07/12/2026)
- [aoe4world: API](https://aoe4world.com/api) e [civilizações RM solo](https://aoe4world.com/api/v0/stats/rm_solo/civilizations) (07/12/2026)
- [W3Champions: map-race-wins](https://website-backend.w3champions.com/api/w3c-stats/map-race-wins) e [repositório](https://github.com/w3champions/website-backend) (07/12/2026)
- [aoe2-guide: dados abertos](https://aoe2-guide.vercel.app/data) (07/12/2026)
- aoestats.io: sem resposta em 03/12 e 07/12/2026
- Relatório anterior: [Matchups e facções: fontes e plano de publicação](https://claude.ai/artifact/HaG49XgW5tvKTYZTFzv4UU)
