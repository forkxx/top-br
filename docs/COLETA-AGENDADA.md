# Coleta agendada

O workflow `Coletar rankings` (`.github/workflows/coleta.yml`) roda duas vezes por hora pelo cron do GitHub
(minutos 17 e 47). Cada jogo só é coletado quando o intervalo dele já passou desde a última coleta com sucesso,
com 20 minutos de folga (`src/lib/agenda-coleta.ts`):

| Jogo | Intervalo |
| --- | --- |
| Age of Empires IV | 1 h |
| StarCraft II (CBSC2) | 1 h |
| Warcraft III, Age of Empires II, Age of Mythology | 3 h |

Assim, se o GitHub atrasar ou pular um horário (em 29 e 30/11/2026 só 3 de 6 agendamentos rodaram, com 1 a 2 h
de atraso), o horário seguinte cobre, e uma execução a mais não coleta nada nem publica o site à toa.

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

Com `agendada=true` a regra dos intervalos vale igual, então o cron do GitHub e o agendador de fora podem rodar
juntos sem coletar em dobro.

## Medidas de cada coleta

Cada jogo grava em `dados/estado.json`, além do resultado, as medidas da última tentativa: `duracaoS`,
`chamadas`, `novasTentativas`, `http429`, `naoMudou304` (respostas "não mudou" das requisições condicionais) e
`kbBaixados`. Os jogos são coletados em paralelo; dentro de cada jogo as chamadas seguem uma por vez, com as
mesmas pausas de antes.
