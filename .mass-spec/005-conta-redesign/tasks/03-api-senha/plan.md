# Plano de 03-api-senha

## Desenho

**Feature `auth`, a regra da troca**

- `auth.errors.ts`: `InvalidPasswordError extends UnprocessableEntityException`, com `errorCode: 'invalid_password'` e o `detail` do contrato. Mora em `auth`, um arquivo público, porque é a regra de `auth` que o lança e a `05-api-exclusao` o reaproveita sem `account` virar dependência de `auth`.
- `users.service.ts` (só o necessário): `findCredentialsById(id)`, no molde de `findCredentialsByEmail`.
- `auth.service.ts`: `changePassword(user, currentPassword, newPassword)`, na ordem:
  1. lê as credenciais por `findCredentialsById` e confere com `passwordHasher.verify(currentPassword, credentials?.passwordHash)`, mesmo sem credencial; falso lança `InvalidPasswordError` (`.claude/skills/nestjs-auth/SKILL.md`, Rules that matter);
  2. `passwordHasher.hash(newPassword)` e `users.setPasswordHash`;
  3. `signInService.rotateSession()`, que dá ID novo à sessão do navegador e regrava o cookie; `null` (a sessão sumiu no meio) lança `AuthenticationError` 401, como o guard;
  4. `sessions.revokeAll(user.id, { except: <id da sessão nova> })`, do `SessionService`;
  5. avisa o `PasswordChangedNotifier` (abaixo), sem esperar o envio.
- `password-changed.notifier.ts`: o envio de hoje passa a um método público, `passwordChanged(userId)`, que o evento `password-reset` e o `changePassword` chamam; a falha continua no log, e `onModuleDestroy` continua esperando os envios.

**Feature nova `account`** (`apps/api/src/account/`, `breakdown.md`, Decisões transversais)

- `account.module.ts`: importa `AuthModule` e `UsersModule` (e o que a `05` acrescentar); registrado em `app.module.ts`, depois dos módulos que ele importa.
- `account.schemas.ts`: `changePasswordSchema = z.object({ currentPassword: z.string().max(1024), newPassword: <o schema da nova senha do cadastro> })`. O schema da nova senha passa a ser exportado por um arquivo público de `auth`, para a regra de 12 a 128 caracteres ficar num lugar só.
- `account-password.controller.ts`: `@Controller('users/me/password')`, `@ApiCookieAuth()`; `@Post()` com `@HttpCode(204)`, `@Can.Anyone()`, `@Throttle({ default: { limit: 10, ttl: 60_000 } })` (o rastreador já conta por usuário com sessão: `apps/api/src/http/rate-limit.module.ts`), `@ApiNoContentResponse` e os erros declarados como nas rotas vizinhas. Chama `AuthService.changePassword(user, ...)`.
- O prefixo `users/me/...` num controller de outra feature convive com o `UsersController` (`users`): rotas diferentes, sem conflito no Nest.

**Web e API falsa**

- `pnpm generate`.
- `apps/web/test/fake-api.ts`: `POST /api/v1/users/me/password` do contrato, com o email "senha alterada" registrado como na redefinição; uma linha no comentário do topo, com `(03-api-senha)`.

**Fica para a `integrate`:** um documento novo da feature `account` em `docs/api/reference/`, o catálogo (`invalid_password`) e os limites em `pipeline-http.md`, e a troca de senha em `autenticacao.md`.

## Passos

1. **Aceitação, em `apps/api/test/account-password.e2e-spec.ts`**, um teste por cenário, com o ID no nome; duas sessões da mesma conta por dois agentes do Supertest:
   - `CA-06`: 204; o cookie novo da sessão A responde 200 em `GET /users/me`, o antigo da A e o da B respondem 401; o login com a nova é aceito, com a antiga é recusado.
   - `CA-07`: `mailbox(app)` tem o email "senha alterada" para a conta.
   - `CA-08`: senha atual errada → 422 `/problems/invalid_password`; o login com a de antes é aceito e a B continua.
   - `CA-09`: 11 chamadas com a senha errada, de dois `X-Forwarded-For` diferentes, num app criado com `createTestApp(..., { rateLimit: true })`, que mantém o `ThrottlerGuard` de verdade (`apps/api/test/create-test-app.ts`); a 11ª recebe 429 com `Retry-After`.

   Ao fim: os quatro falham com 404 na rota que não existe.
2. **Os outros casos do contrato:** nova senha curta ou longa → 400; campo ausente → 400; sem sessão → 401; a nova igual à atual → 204 (Q-006).
3. **Unitários:** `auth.service.spec.ts` cobre `changePassword` (a ordem: confere, grava, rotaciona, revoga as outras, avisa; senha errada não grava nada) com os colaboradores falsos; `password-changed.notifier.spec.ts` cobre `passwordChanged` chamado direto.
4. **Implementação, na ordem:** o erro; `findCredentialsById`; o notificador; `changePassword`; a feature `account` e o registro no `app.module.ts`. Ao fim: os passos 1 a 3 passam, menos o teste do OpenAPI.
5. **`pnpm generate`.** Ao fim, `test/openapi.e2e-spec.ts` passa.
6. **API falsa do web.** Ao fim, `pnpm lint` e `pnpm test` do web passam.
7. Checks e passos de qualidade (`.mass-spec/context.md`, Checks e Passos de qualidade), com as portas 3923 e 4923.

## Convenções

- **Conferir a senha pelo `PasswordHasher`, mesmo sem credencial,** e só então decidir (`.claude/skills/nestjs-auth/SKILL.md`, Rules that matter).
- **Rotacionar a sessão numa mudança de privilégio** com `signInService.rotateSession()` (`.claude/skills/nestjs-auth/references/authentication.md`, Sessions).
- **Rota de qualquer usuário autenticado** leva `@Can.Anyone()`, como o `GET /users/me` (`apps/api/src/users/users.controller.ts`; `.claude/skills/nestjs-auth/SKILL.md`).
- **Limite próprio** com `@Throttle` na rota, como o `POST /organizations` (`apps/api/src/organizations/organizations.controller.ts`; `docs/api/reference/pipeline-http.md`, Limites).
- **Commit.** `feat(account):`, sem `!`: a rota é nova.

## Ações ⚠️ previstas

Nenhuma.
