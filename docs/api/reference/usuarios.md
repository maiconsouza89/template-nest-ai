# Usuários

Referência da feature `users`: as rotas, a tabela, o que o `UsersService` oferece às outras features, os erros e o comando que promove um usuário a administrador. Cadastro e login estão em [Autenticação](autenticacao.md).

## Rotas

Ficam sob `/api/v1` e exigem o access token.

| Rota | Quem pode | Resposta | Erros |
|---|---|---|---|
| `GET /users/me` | Qualquer usuário autenticado | 200 com o usuário autenticado | 401 |
| `GET /users` | `admin` | 200 com `{ items, nextCursor }` | 400 `validation_error`, 401, 403 `forbidden` |

Um usuário, nas duas rotas:

```json
{
  "id": "0198c0de-0000-7000-8000-000000000001",
  "email": "ana@example.com",
  "emailVerified": false,
  "role": "user",
  "createdAt": "2026-12-01T12:00:00.000Z",
  "updatedAt": "2026-12-01T12:00:00.000Z"
}
```

- A resposta é montada por `toUserResponse`, de `apps/api/src/users/users.mapper.ts`, que lista os campos um a um: o hash da senha nunca sai, e um campo novo da conta só aparece depois de listado no mapper.
- O formato vem de `userResponseSchema`, schema Zod do mesmo arquivo, com um `example`, que o documento OpenAPI mostra como o componente `UserResponse`. O tipo `UserResponse` é inferido dele, e as duas rotas e o cadastro o declaram no [OpenAPI](pipeline-http.md#o-que-entra-no-documento); a lista, com `pageResponseSchema(userResponseSchema)`. As datas saem como texto ISO 8601.
- `GET /users/me` devolve a conta que a autenticação já carregou do banco na requisição.
- `GET /users` lista as contas em ordem de criação e aceita `?limit=&cursor=`; veja [Paginação](banco-de-dados.md#paginação). Quem não é `admin` recebe 403 antes de a query ser validada.
- Quem pode listar é decidido por `UsersPolicy.list`; veja [Autorização](autorizacao.md#policies).

## Tabela `users`

Declarada em `apps/api/src/users/users.table.ts`.

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | Chave primária, gerada pelo banco com `uuidv7()`. |
| `email` | `text` | Obrigatório e único (`users_email_unique`). Só em minúsculas (`users_email_lower_check`). |
| `password_hash` | `text` | Obrigatório. |
| `email_verified` | `boolean` | Obrigatório; `false` por padrão. |
| `role` | `text` | `user` ou `admin` (`users_role_check`); `user` por padrão. |
| `created_at` | `timestamptz` | Obrigatório; hora do banco na criação. |
| `updated_at` | `timestamptz` | Obrigatório; hora do banco na criação e em toda atualização feita pelo repositório. |

O arquivo também exporta o tipo `User` (uma linha da tabela, com os campos em camelCase), `USER_ROLES` e `UserRole`. O tipo `User` inclui o hash da senha e fica dentro da feature: o `UsersService` nunca o devolve.

## Email

O `UsersService` tira os espaços das pontas do email e o converte para minúsculas antes de gravar ou procurar. `Ana@Example.com` e `ana@example.com` são a mesma conta.

O banco recusa um email com maiúsculas, com o erro `23514` do PostgreSQL. O repositório não normaliza: quem grava sem passar pelo service entrega o email já em minúsculas.

## `UsersService`

É o que o `UsersModule` exporta. Outra feature importa o `UsersModule` e injeta o service; o repositório é privado da feature.

| Método | Resultado | Erro |
|---|---|---|
| `create({ email, passwordHash })` | A conta criada, com `role: 'user'` e `emailVerified: false`. | `EmailAlreadyRegisteredError` quando o email já tem conta. |
| `findById(id)` | A conta, ou `undefined`. | |
| `list({ limit, cursor? })` | Uma página de contas, em ordem de criação: `{ items, nextCursor }`. | |
| `findCredentialsByEmail(email)` | `{ id, email, passwordHash }` da conta com o email, ou `undefined`. | |
| `setPasswordHash(id, passwordHash)` | Nada; troca o hash da senha da conta. | |
| `markEmailVerified(id, email)` | `true` se marcou `emailVerified` na conta; `false` se a conta não existe ou o email dela não é mais `email`. | |
| `promoteToAdmin(email)` | A conta, agora com `role: 'admin'`. | `UserNotFoundError` quando nenhuma conta tem o email. |

O arquivo do service exporta dois tipos:

- `UserAccount`: o usuário sem o hash da senha (`id`, `email`, `emailVerified`, `role`, `createdAt`, `updatedAt`). É o que `create`, `findById`, `list` e `promoteToAdmin` devolvem e o tipo do usuário autenticado; veja [Autenticação](autenticacao.md#usuário-autenticado). Uma coluna nova da tabela só aparece nele depois de listada em `toUserAccount`.
- `UserCredentials`: `{ id, email, passwordHash }`, só para conferir ou redefinir uma senha. O `email` é o que a conta tem gravado. `findCredentialsByEmail` é o único método que entrega o hash.

`create` grava só o email e o hash da senha. Qualquer outro campo do objeto recebido é ignorado: papel e verificação de email não são definidos na criação.

O email duplicado é decidido pela constraint única, não por uma consulta anterior: de dois cadastros simultâneos com o mesmo email, um cria a conta e o outro recebe `EmailAlreadyRegisteredError`.

## Erros

Declarados em `apps/api/src/users/users.errors.ts`.

| Classe | Estende | `errorCode` | Status |
|---|---|---|---|
| `EmailAlreadyRegisteredError` | `ConflictException` | `email_already_registered` | 409 |
| `UserNotFoundError` | `NotFoundException` | `user_not_found` | 404 |

## Repositório

O `UsersRepository`, de `apps/api/src/users/users.repository.ts`, é uma classe `@Injectable()` registrada nos `providers` do módulo. O service a injeta pela própria classe.

| Método | Comportamento |
|---|---|
| `create({ email, passwordHash })` | Um `INSERT ... RETURNING`. A violação de `users_email_unique` vira `EmailAlreadyRegisteredError`, com o erro do driver em `cause`. Outros erros do banco passam como vieram. |
| `findById(id)` e `findByEmail(email)` | Um `SELECT` pela chave primária ou pelo email, já em minúsculas. Devolvem a linha inteira, ou `undefined`. |
| `findPage({ limit, cursor? })` | Um `SELECT` das contas com `id` maior que o cursor, em ordem de `id`, com uma linha a mais que o `limit`. Devolve `{ items, nextCursor }` com as linhas inteiras. |
| `setPasswordHash(id, passwordHash)` | Um `UPDATE` do hash da senha. |
| `setEmailVerified(id, email)` | Um `UPDATE ... WHERE id = ... AND email = ...`. Devolve `true` quando atualizou uma linha. |
| `setRoleByEmail(email, role)` | Um `UPDATE ... WHERE email = ... RETURNING`. Devolve o usuário atualizado, ou `undefined` quando nenhuma conta tem o email. |

## Comando `users:promote`

```bash
pnpm users:promote <email>               # na máquina local, depois de `pnpm build`
node dist/users/users.cli.js <email>     # na imagem de produção
```

Dá o papel `admin` a uma conta que já existe. É a forma de criar o primeiro administrador: a aplicação não promove ninguém ao subir e não tem usuário inicial com senha fixa.

O script roda o código compilado, como o `start:prod`. A imagem de produção não tem o pnpm: nela, chame o arquivo direto. Sobe um contexto do Nest só com a configuração, o banco e o `UsersModule`, sem servidor HTTP. Lê o mesmo ambiente da aplicação, do shell ou do `apps/api/.env`, e valida todas as variáveis, não só `DATABASE_URL`.

| Código de saída | Situação | Saída |
|---|---|---|
| 0 | Conta promovida. Promover quem já é `admin` também sai com 0. | `<email> is now an admin.` |
| 1 | Os argumentos não são exatamente um email. Não valida o ambiente nem conecta ao banco. | `Usage: users:promote <email> (in the image: node dist/users/users.cli.js <email>)` |
| 1 | Nenhuma conta tem o email, ambiente inválido ou banco inacessível. | O erro não capturado, com a pilha: `UserNotFoundError`, `Config validation error:` ou o erro do banco. |

O email é normalizado pelo service. Só o primeiro argumento é lido. A mensagem de sucesso vai para a saída padrão e as demais para a saída de erro.

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/src/users/users.module.ts` | `UsersModule`: registra o controller, o service, a policy e o repositório, e exporta o service. |
| `apps/api/src/users/users.controller.ts` | As rotas `GET /users/me` e `GET /users`. |
| `apps/api/src/users/users.policy.ts` | `UsersPolicy`: quem pode listar as contas. |
| `apps/api/src/users/users.mapper.ts` | `userResponseSchema`, com exemplo, e `toUserResponse`: a resposta das rotas de `users` e do cadastro (`POST /auth/register`). |
| `apps/api/src/users/users.service.ts` | `UsersService` e os tipos `UserAccount` e `UserCredentials`. |
| `apps/api/src/users/users.repository.ts` | `UsersRepository`. |
| `apps/api/src/users/users.table.ts` | Tabela `users` e os tipos `User` e `UserRole`. |
| `apps/api/src/users/users.errors.ts` | Erros de domínio. |
| `apps/api/src/users/users.cli.ts` | Comando `users:promote`. |
| `apps/api/src/database/page.ts` | `Page`, `PageParams`, `toPage` e `mapPage`; veja [Paginação](banco-de-dados.md#paginação). |
| `apps/api/src/database/unique-violation.ts` | `isUniqueViolation`; veja [Banco de dados](banco-de-dados.md#violação-de-unicidade). |

Para promover uma conta passo a passo, veja [Promover um usuário a administrador](../how-to/promover-usuario-a-admin.md).
