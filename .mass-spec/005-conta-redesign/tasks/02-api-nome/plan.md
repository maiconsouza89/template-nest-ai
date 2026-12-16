# Plano de 02-api-nome

## Desenho

**Feature `users`**

- `users.table.ts`: coluna `name: text()`, anulável, sem índice. Migration gerada com `pnpm db:generate --name=add_name_to_users`; as contas que existem ficam com `null`.
- `users.schemas.ts` (novo, ou no arquivo de schemas que a feature já tenha): `accountNameSchema = z.string().trim().min(1).max(100)`, a regra do nome de uma organização (`apps/api/src/organizations/organizations.schemas.ts`), e `updateMeSchema = z.object({ name: accountNameSchema })`. O schema é exportado por um arquivo público, para o cadastro, em `auth`, usá-lo sem repetir a regra: `users.service.ts` reexporta o tipo, e o schema mora em `users.mapper.ts` se a regra de arquitetura não deixar `auth` importar `users.schemas.ts` (`docs/api/reference/arquitetura.md`, Conceitos que as regras usam). O implementador confere com `pnpm lint:arch` e escolhe.
- `users.service.ts`: `UserAccount` ganha `name`, listado em `toUserAccount`; `NewUser` ganha `name`; `create` grava o nome; `rename(id, name)` novo, que devolve a conta.
- `users.repository.ts`: `create` grava `name`; `setName(id, name)` com `update ... returning()`.
- `users.mapper.ts`: `userResponseSchema` ganha `name: z.string().nullable()`, com o exemplo `"Ana Souza"`; `toUserResponse` lista o campo.
- `users.controller.ts`: `@Patch('me')`, `@Can.Anyone()`, `@Body({ schema: updateMeSchema })`, `@ApiOkResponse({ standardSchema: userResponseSchema })`.

**Feature `auth`, o cadastro**

- `auth.schemas.ts`: `credentialsSchema` ganha `name: accountNameSchema`; no ramo do cadastro com organização, `organizationName` passa a `.optional()`. O `z.xor` continua: o ramo sem `invitationToken` aceita `organizationName` ausente, e os dois juntos continuam recusados. O cadastro só com `name`, email e senha cai no ramo da organização.
- `auth.service.ts`, `register`: passa `name` na conta e `input.organizationName ?? DEFAULT_ORGANIZATION_NAME`, a constante `'Minha organização'`, ao `createWithOwner`. A constante mora em `auth.service.ts`, perto do único uso.

**A pessoa nas respostas**

- `tasks.repository.ts`: as duas junções de `users` (autor e responsável) selecionam também `name`; `tasks.mapper.ts`: `personSchema` ganha `name: z.string().nullable()`, e `toPerson` o lista.
- `organizations.repository.ts`: a lista de membros e o convite (quem convidou) selecionam `name`; `organizations.mapper.ts`: `memberResponseSchema` e o `invitedBy` ganham `name`, com os exemplos.
- Os exemplos do `.meta()` passam a ter `"name": "Ana Souza"` e um `null`.

**A pessoa nos emails**

- Uma função `personLabel({ name, email })` → `"Ana Souza (ana@example.com)"` ou `"ana@example.com"`, num arquivo público de `users` (`users.service.ts`), usada por `organizations.service.ts` onde hoje passa `user.email` a `invitedBy`, `removedBy` e `transferredBy`. Os templates não mudam: o texto já é `{{ invitedBy }} convidou você`.

**Web e API falsa**

- `pnpm generate` regrava `apps/api/openapi.json` e `apps/web/src/lib/api/schema.d.ts`.
- `apps/web/src/features/auth/register/create-account.api.ts` e o cadastro a convite mandam `name` provisório, o email, só para compilar; a `06-web-cadastro` o troca pelo campo (task.md, Limites). Um comentário `// Provisional until 06-web-cadastro` marca a linha.
- `apps/web/test/fake-api.ts`: `name` em `GET /users/me`, nos membros, nas tarefas e nos convites; `PATCH /api/v1/users/me`; o controle `PATCH /__accounts`; `POST /auth/register` exige `name` e cria "Minha organização" sem `organizationName`. Uma linha no comentário do topo para cada um, com `(02-api-nome)`.

**Fica para a `integrate`:** `docs/api/reference/usuarios.md` (o campo, a rota), `autenticacao.md` (o cadastro), `tarefas.md` e `organizacoes.md` (a pessoa com nome) e `email.md` (a pessoa nos emails).

## Passos

1. **Aceitação, um teste por cenário, com o ID no nome:**
   - `apps/api/test/auth.e2e-spec.ts`: `CA-01` (o cadastro sem `organizationName` cria "Minha organização" e `GET /users/me` traz o nome) e `CA-02` (sem `name`, 400 e nenhuma conta).
   - `apps/api/test/users.e2e-spec.ts`, num `describe('PATCH /users/me')`: `CA-03` (o nome aparado volta e fica) e `CA-04` (só espaços, 400, e o nome de antes fica).
   - `apps/api/test/organizations.e2e-spec.ts` e `tasks.e2e-spec.ts`: `CA-05`, com Ana nomeada e Bia sem nome, conferindo a tarefa, os membros e o convite; `CA-21`, os dois convites com o texto lido por `mailbox(app)`.

   Ao fim: os seis falham pelo motivo certo (o campo que falta, a rota que não existe, o 201 em vez do 400).
2. **Os outros casos do contrato:** `PATCH /users/me` com mais de 100 caracteres, sem `name` e sem sessão (401); o cadastro com `organizationName` e `invitationToken` juntos continua 400; o cadastro a convite com `name` grava o nome; a conta antiga, criada sem nome no teste, responde `"name": null`.
3. **Unitários:** `auth.schemas.spec.ts` cobre o `name` obrigatório e `organizationName` opcional; um teste de `personLabel` com e sem nome.
4. **Implementação, na ordem:** a tabela e a migration; `users` (schema, repositório, service, mapper, controller); o cadastro; as junções e os mappers de `tasks` e `organizations`; `personLabel` e os três usos. Ao fim: os passos 1 a 3 passam, menos o teste do OpenAPI.
5. **`pnpm generate`.** Ao fim, `test/openapi.e2e-spec.ts` passa.
6. **Web:** o `name` provisório e a API falsa. Ao fim, `pnpm lint`, `pnpm test` e `pnpm test:e2e` do web passam, sem nenhuma tela mudar.
7. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3922 e 4922.

## Convenções

- **Quebra de contrato.** `name` obrigatório no cadastro muda um contrato HTTP existente: o commit é `feat(users)!:`, com o rodapé `BREAKING CHANGE:` dizendo o campo novo (`CONTRIBUTING.md`, Mudanças incompatíveis).
- **Campo anulável no schema de resposta.** `.nullable()` só quando `null` tem sentido para o cliente, como aqui, a conta sem nome (`.mass-spec/context.md`, Convenções, `apps/api`; ADR 0013).
- **A regra do nome uma vez só.** O schema do nome mora em `users` e o cadastro o importa (`docs/api/reference/arquitetura.md`, Regras do dependency-cruiser).

## Ações ⚠️ previstas

Nenhuma.
