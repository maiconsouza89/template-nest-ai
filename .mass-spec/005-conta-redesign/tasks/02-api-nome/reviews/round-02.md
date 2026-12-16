# Rodada 02 de 02-api-nome

## Veredito

- CA-01: atendido
- CA-02: atendido
- CA-03: atendido
- CA-04: atendido
- CA-05: atendido
- CA-21: atendido

## Achados

Nenhum que reprove.

### O achado da rodada 01 foi corrigido

- O commit `204184a` (`fix(mail): restore the email templates to their original formatting`) devolve os sete templates de `apps/api/src/mail/templates/` ao estado anterior à task. `git diff 251568c 204184a -- apps/api/src/mail/templates/` sai vazio. Os templates, o "senha alterada" e os emails à própria conta ficam como estavam (task.md, Limites; `.prettierignore`).
- O mesmo commit também quebra em linhas mais curtas os dois comentários longos que a rodada 01 apontou, em `apps/api/src/auth/auth.service.ts` e `apps/api/src/tasks/tasks.repository.ts`. Só muda comentário.

### O que foi conferido neste commit (`204184a`)

- **Cenários, pelos testes.** Cada cenário tem um teste com o ID no nome que exercita o Dado/Quando/Então. Rodei todos, e cada um passou com saída 0 (`evidence/CA-NN.md`, as execuções do commit `204184a`):
  - CA-01: `auth.e2e-spec.ts` e `auth.service.spec.ts`. O teste e2e confere o 201, o `GET /users/me` com o nome e a organização única, "Minha organização", com Ana como `owner`.
  - CA-02: `auth.e2e-spec.ts`, com o 400 `validation_error` no `name` e nenhuma conta criada.
  - CA-03 e CA-04: `users.e2e-spec.ts`. No CA-03, a conta começa sem nome. No CA-04, o 400 e o nome que continua.
  - CA-05: `organizations.e2e-spec.ts` (os membros e o `invitedBy` do convite, na resposta e na lista) e `tasks.e2e-spec.ts` (o `author` com nome e o `assignee` com `null`, lidos por um owner).
  - CA-21: `organizations.e2e-spec.ts`. O teste lê o texto dos dois emails do convite pelo `mailbox(app)`.
- **Cenários, por fora dos testes.** Rodei os seis contra a API real: o `dist/main.js` do build deste commit, na porta 4952, com o banco próprio `verify_02_api_nome` (migrado com `drizzle-kit migrate`) no PostgreSQL local e o Mailpit. Usei o script `evidence/support/exercise.mjs`, copiado para o scratchpad. Todas as execuções saíram 0. No CA-21, o email para Eva traz "Ana Souza (ana…@example.com) convidou você", e o para Caio traz "bia…@example.com convidou você", sem "Sem nome" e sem o email entre parênteses. A conta sem nome (Bia, e a conta do CA-03) foi feita com `UPDATE users SET name = NULL`, porque o cadastro agora exige o nome.
- **Contrato.** `pnpm exec turbo run generate --force` não deixa diferença: o `openapi.json` e o `schema.d.ts` do commit são os gerados. Na API real, também conferi:
  - `PATCH /users/me` responde 400 `validation_error` no `name` com mais de 100 caracteres, sem `name` e com `""`; sem sessão, responde 401. A conta de email não verificado renomeia (Q-003).
  - O cadastro com `organizationName` e `invitationToken` juntos responde 400. O cadastro com `organizationName: "Acme"` cria "Acme".
  - Os exemplos do `.meta()` trazem `"name": "Ana Souza"` (e `null` no `assignee`).

  A API falsa tem os blocos de `(02-api-nome)`: `name` nas pessoas, `PATCH /users/me`, `PATCH /__accounts`, `name` obrigatório no cadastro e "Minha organização". As contas de `FAKE_ACCOUNTS` começam sem nome.
- **Limites.**
  - Nenhum `.skip`, `.only` ou `.todo` novo.
  - O único teste removido ("answers 400 on both fields of the two forms without either") cobria o cadastro sem `organizationName`, que a spec agora aceita, e foi trocado pelo do CA-01.
  - A migration `20261216141648_add_name_to_users` saiu do `db:generate`.
  - Nada mudou em `apps/api/src/mail/`, no `invitedBy` anulável, na chave estrangeira dos convites nem nas rotas de senha, sessões e exclusão.
  - Nenhuma ação ⚠️ fora do previsto.
- **Convenções.**
  - O commit da mudança é `feat(users)!:` com o rodapé `BREAKING CHANGE:`.
  - `name` é `.nullable()` só na resposta.
  - A regra do nome mora em `users.mapper.ts`, um arquivo público, e o cadastro a importa.
  - O controller declara `@Body({ schema })` e `@ApiOkResponse({ standardSchema })`.
  - O repositório faz `update … returning()`, e não há Drizzle no service.
  - O `lint:arch` passa.
- **Checks**, todos com saída 0 neste commit:
  - `pnpm exec turbo run lint check-types lint:arch --force` e `pnpm lint`, com o `prettier --check .`.
  - `pnpm exec turbo run build --force`, com `apps/web/.next` apagado antes.
  - `pnpm exec turbo run test --force`: API 144, web 836.
  - `pnpm exec turbo run test:int --force`: 91.
  - `pnpm exec turbo run test:e2e --force --env-mode=loose`, com `E2E_WEB_PORT=3922` e `E2E_FAKE_API_PORT=4922`: API 239, web 354.

## Observações de convenção

- **O 400 de "os dois juntos" mudou de conteúdo** (já registrado na rodada 01). `errors` passa de `[{ path: 'body' }]` a `invitationToken` e `organizationName`, e o `openapi.json` ganha os dois campos `{ "not": {} }`. O commit anuncia isso no `BREAKING CHANGE:`. Vale registrar na `integrate`, em `docs/api/reference/autenticacao.md`.
- **O nome provisório do web é o email** (`apps/web/src/features/auth/register/actions.ts`, `name: email.slice(0, 100)`), como o plano prevê. A `06-web-cadastro` precisa entrar antes de qualquer entrega, porque o `spec.md`, Domínio e armadilhas, diz que "Sem nome" não é o email.
- **No `fake-api.ts`, o cadastro com `organizationName` continua sem criar organização,** "as before". Isso fica fora do contrato da API falsa, que só fala do caso sem o campo.
- **As migrations geradas terminam sem quebra de linha.** É a saída do `drizzle-kit`, e a pasta está no `.prettierignore`.
- **O banco de verificação `verify_02_api_nome` ficou no PostgreSQL local** (container `template-nest-ai-postgres-1`). O modo automático bloqueou o `DROP DATABASE` no fim. A API de verificação foi parada. Para apagar o banco: `docker exec template-nest-ai-postgres-1 psql -U app -d postgres -c "DROP DATABASE verify_02_api_nome"`.
