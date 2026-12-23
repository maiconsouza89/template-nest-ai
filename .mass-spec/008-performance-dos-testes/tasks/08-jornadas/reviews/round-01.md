# Rodada 01 de 08-jornadas

Commit avaliado: `ea7e079f7c20b3a514705085327dae57e76a9bac`.

## Veredito

- CA-23: atendido
- CA-24: atendido
- CA-25: atendido
- CA-26: atendido
- CA-27: atendido

## Achados

Nenhum que reprove. O CA-27 passa na borda, e a conta depende da tentativa que se deixa de fora; veja abaixo.

O que sustenta o veredito, além de `evidence/`:

- **CA-23 a CA-25:** as três jornadas passam em `pnpm test:journey`. Uma sonda do verificador, sem usar os apoios da entrega para agir na página ou ler o email, repete cada fluxo e lê o banco por SQL: `email_verified` vai de `f` a `t`; a aba Membros não mostra o Edu enquanto o convite está pendente e mostra depois do aceite, com `member` no banco; o status da tarefa vai de `todo` a `done`. Com a regra quebrada no `dist/` da API de um clone descartável (a confirmação não grava, o aceite não cria a participação, o PATCH ignora o status), a jornada daquele cenário falha.
- **CA-26:** com o ambiente de desenvolvimento de pé e com dados (5 contas, 6 organizações, 3 tarefas), o md5 dos dados do banco, o total de emails, a lista de arquivos do bucket e a de volumes são os mesmos antes e depois, também depois de um `SIGINT` no meio dos testes. Nenhum container, rede ou processo das jornadas sobra. O ambiente da API em execução só aponta para os containers das jornadas, e elas passam também com `.env` plantados na raiz, em `apps/api` e em `apps/web`, e com variáveis no shell, que apontam para endereços sem serviço.
- **CA-27, o job:** `Test (journey)` passa nas quatro tentativas da execução 51313395649 (81 a 116 s). Ele é uma entrada da matriz de `test`, que está no `needs` de `CI passed`, a única verificação exigida na `main`. Com só `apps/api` mudado, `--affected` não escolheria a task; o job não leva o argumento e roda as jornadas.
- **CA-27, o tempo:** 269, 305, 1163 e 280 s. Na 3ª tentativa, o passo "Install the browser of Playwright" da parte 3/4 levou 934 s; isso é atraso do executor, fora desta entrega.

  | Tentativas na conta | Mediana |
  |---|---|
  | 1, 2 e 4 (sem a que travou) | 280 s (4 min 40 s) |
  | As quatro | 292,5 s (4 min 52 s) |
  | 1, 2 e 3 (as três primeiras) | 305 s (5 min 05 s), 5 s acima da meta |

  O veredito usa as duas primeiras linhas. Quem define o tempo é a parte 2/4 do e2e do web (242 a 271 s), e não as jornadas. O usuário já aceitou a meta na borda para esta task (Q-07-003).
- **Contrato:** o comando roda da raiz, mostra "Running 3 tests using 1 worker" e "3 passed", e o job se chama `Test (journey)`.
- **Limites:** o diff não toca `src/`, os testes que existiam, o `playwright.config.ts` do e2e, os shards nem o `pnpm-lock.yaml`. As tentativas no CI (2) são as que o e2e já tinha. Nenhuma ação ⚠️ foi feita, como o plano prevê. São só três jornadas, sem erros nem variações.
- **Checks**, com `TURBO_FORCE=true`, sem nada do cache: `pnpm lint`, `pnpm build`, `pnpm test` (API 223, web 1416), `pnpm test:int` (108), `pnpm test:e2e` (API 309, web 459) e `pnpm test:journey` (3) passam. `pnpm lint:docs` também. O `actionlint` só aponta os `SC2086` e o `SC2016` que já existiam.

## Observações de convenção

- O passo que instala o navegador já travou três vezes nesta spec, segundo a Q-08-001 (o verificador só conferiu a do pull request #115), e só o prazo de 20 min do job o limita. Um `timeout-minutes` no passo mostraria a falha mais cedo. É mudança para outra entrega.
- As imagens do PostgreSQL, do Mailpit e do RustFS se repetem em `apps/web/test/journey/compose.yml`, e nada confere que continuam iguais às do `docker-compose.yml`. A regra está escrita em `docs/web/reference/testes.md`; hoje são iguais.
- O Mailpit de desenvolvimento estava vazio na conferência do CA-26: a prova é que nenhum email chegou lá, e não que um email existente foi preservado. O endereço do Mailpit que os testes esvaziam vem do container das jornadas.
- O Ctrl-C repetido num pseudoterminal, descrito em `evidence/CA-26.md`, é medida do implementador. O verificador só repetiu a interrupção com um `SIGINT`.
