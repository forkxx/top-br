# Coleta agendada

O workflow `Coletar rankings` (`.github/workflows/coleta.yml`) roda duas vezes por hora pelo cron do GitHub
(minutos 17 e 47), além das chamadas do agendador de fora (abaixo).

A coleta é **sincronizada** (desde 02/12/2026): todos os jogos (AoE4, AoE2, WC3, AoM e SC2) são coletados juntos,
na mesma execução e com o mesmo horário de dados, uma vez por horário de coleta. O ritmo fica em
`HORAS_ENTRE_COLETAS` (`src/lib/agenda-coleta.ts`, hoje **3 h**, por escolha do Max em 02/12/2026; os horários contam a partir de
00:00 UTC, ou seja 00h, 03h, 06h, 09h, 12h, 15h, 18h e 21h em Brasília).

- A primeira chamada de cada horário coleta todos os jogos e publica o site uma vez só: os cartões de
  "Todos os jogos" e o Relatório do dia saem com dados do mesmo momento.
- As chamadas seguintes do mesmo horário só tentam de novo o jogo que falhou; se todos deram certo, não coletam
  nada nem publicam o site à toa.
- Se o GitHub atrasar ou pular uma chamada (em 29 e 30/11/2026 só 3 de 6 agendamentos rodaram, com 1 a 2 h de
  atraso), a chamada seguinte cobre.

Custo com 3 h: os jogos rodam em paralelo e o mais lento (WC3, ~100 s e ~120 chamadas à W3Champions) define o
tempo, uns 2 a 3 min por coleta, 8 coletas e 8 publicações por dia mais a publicação. O repositório é público, então os minutos do Actions não são
cobrados. A leitura completa do ranking do AoE2 roda uma vez por dia
fora da coleta, no workflow `Lista completa do AoE2` (01:40 de Brasília, `scripts/aoe2-completa.ts`), e só grava
`dados/cache/aoe2-br-completo.json`, sem publicar o site; as coletas leem o top 5.000 e os brasileiros dessa lista.
Até 11/12/2026 ela rodava dentro da coleta das 00h, que levava ~5 min em vez de ~2. Os snapshots ficam 35 dias e depois viram um ponto por dia
em `dados/historico/`.

## Agendador de fora (opcional, recomendado)

Para não depender só do cron do GitHub, um serviço de agendamento (por exemplo o cron-job.org, gratuito) pode
chamar o mesmo workflow a cada 30 minutos:

1. No GitHub, crie um token *fine-grained* em Settings → Developer settings → Personal access tokens, só para o
   repositório `top-br`, com a permissão **Actions: Read and write** e nada mais.
2. No agendador, crie uma tarefa a cada 30 minutos com:
   - Método: `POST`
   - URL: `https://api.github.com/repos/forkxx/top-br/actions/workflows/coleta.yml/dispatches`
   - Cabeçalhos: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`
   - Corpo: `{"ref":"main","inputs":{"agendada":"true"}}`
3. A resposta certa é `204`. Cada chamada aparece em Actions como "workflow_dispatch".

Com `agendada=true` a regra do horário de coleta vale igual, então o cron do GitHub e o agendador de fora podem rodar
juntos sem coletar em dobro.

## Medidas de cada coleta

Cada jogo grava em `dados/estado.json`, além do resultado, as medidas da última tentativa: `duracaoS`,
`chamadas`, `novasTentativas`, `http429`, `naoMudou304` (sempre 0: as requisições condicionais saíram em 11/12/2026, nenhuma fonte respondia 304) e
`kbBaixados`. Os jogos são coletados em paralelo; dentro de cada jogo as chamadas seguem uma por vez, com as
mesmas pausas de antes, menos no WC3 (3 ligas por vez) e no ranking da World's Edge (2 páginas por vez).
