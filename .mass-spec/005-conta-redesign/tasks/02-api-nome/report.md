# Relatório de `02-api-nome`

<!-- Rígido: a matriz (uma linha por cenário, com o ID). Gerado por `report`; quem preenche é o verificador. -->

Rodada aceita: 2, commit `204184a2dfe6402dfe2cd201719d7a8125dc7bd4`.

## Cenários

| Cenário | Título | Teste que o cobre | Resultado | Evidência |
|---|---|---|---|---|
| CA-01 | Cadastro com nome e sem nome de organização | `apps/api/test/auth.e2e-spec.ts` e `apps/api/src/auth/auth.service.spec.ts`, "CA-01 (005-conta-redesign)" | atendido | `evidence/CA-01.md` |
| CA-02 | O cadastro sem nome é recusado | `apps/api/test/auth.e2e-spec.ts`, "CA-02 (005-conta-redesign)" | atendido | `evidence/CA-02.md` |
| CA-03 | Alterar o nome | `apps/api/test/users.e2e-spec.ts`, "CA-03 (005-conta-redesign)" | atendido | `evidence/CA-03.md` |
| CA-04 | O nome não volta a vazio | `apps/api/test/users.e2e-spec.ts`, "CA-04 (005-conta-redesign)" | atendido | `evidence/CA-04.md` |
| CA-05 | O nome das pessoas nas respostas | `apps/api/test/organizations.e2e-spec.ts` e `apps/api/test/tasks.e2e-spec.ts`, "CA-05 (005-conta-redesign)" | atendido | `evidence/CA-05.md` |
| CA-21 | O nome de quem convida no email do convite | `apps/api/test/organizations.e2e-spec.ts`, "CA-21 (005-conta-redesign)" | atendido | `evidence/CA-21.md` |

## Checks

<!-- Cada check rodado e o resultado. -->

Todos rodados pelo verificador no commit `204184a`, todos com saída 0:

- `pnpm exec turbo run generate --force`: não muda o `openapi.json` nem o `schema.d.ts`.
- `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm lint` (com `prettier --check .`).
- `pnpm exec turbo run build --force`, com `apps/web/.next` apagado antes.
- `pnpm test`: API 144, web 836.
- `pnpm test:int`: 91.
- `pnpm test:e2e`, com `E2E_WEB_PORT=3922` e `E2E_FAKE_API_PORT=4922`: API 239, web 354.

Os seis cenários também rodaram contra a API real (o `dist/main.js` do build, o PostgreSQL local num banco próprio e o Mailpit), pelo script `evidence/support/exercise.mjs`.

## Desvios do contrato ou do plano

- Com `organizationName` e `invitationToken` juntos, o 400 continua, mas `errors` passa de `[{ path: 'body' }]` a `invitationToken` e `organizationName`. O `openapi.json` ganha os dois campos `{ "not": {} }` (e o `schema.d.ts`, `?: unknown`). O contrato só pede que os dois não venham juntos, e o commit anuncia a mudança no `BREAKING CHANGE:`. Para registrar na `integrate`, em `docs/api/reference/autenticacao.md`.

## Observações de convenção

- O web manda o email como nome provisório (`apps/web/src/features/auth/register/actions.ts`), como o plano prevê. A `06-web-cadastro` precisa entrar antes de qualquer entrega.
- No `fake-api.ts`, o cadastro com `organizationName` continua sem criar organização, "as before". Isso fica fora do contrato da API falsa.
- As migrations geradas terminam sem quebra de linha. É a saída do `drizzle-kit`, e a pasta está no `.prettierignore`.

## Pendências

- Para a `integrate`: `docs/api/reference/usuarios.md`, `autenticacao.md`, `tarefas.md`, `organizacoes.md` e `email.md` (plano, Desenho).
- O banco de verificação `verify_02_api_nome` ficou no PostgreSQL local, porque o modo automático bloqueou o `DROP DATABASE`. Para apagar: `docker exec template-nest-ai-postgres-1 psql -U app -d postgres -c "DROP DATABASE verify_02_api_nome"`.

## Rodadas

<!-- Quantas foram e o que cada correção mudou. -->

- **Rodada 01** (`7b4489c`): CA-01 a CA-05 atendidos, CA-21 não atendido. O commit tinha reformatado com o Prettier os sete templates de `apps/api/src/mail/templates/`, fora do escopo e contra o `.prettierignore`.
- **Rodada 02** (`204184a`): o commit `fix(mail)` devolve os templates ao estado anterior à task (o diff deles contra a base fica vazio) e quebra em linhas mais curtas dois comentários longos. Os seis cenários ficam atendidos.
