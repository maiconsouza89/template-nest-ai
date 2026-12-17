# Plano de 04-api-sessoes

## Desenho

**O que a sessão grava** (`breakdown.md`, Decisões transversais; `contract.md`, O que a API lê ao abrir uma sessão)

- O `@nestjs/authentication` instalado (1.0.0) tem a opção `session.metadata: (request) => Record<string, unknown>`, que o `SignInService.signIn()` chama com `{ headers, ip }` da requisição e grava na coluna `metadata` (`node_modules/@nestjs/authentication/dist/interfaces/session.interface.d.ts`, `SessionOptions.metadata`). É por ela que a sessão ganha os dois dados, sem mexer em `AuthService.login`.
- `apps/api/src/auth/session-metadata.ts` (novo): `sessionMetadata(request: SessionRequest)` devolve `{ userAgent?, ip? }`. O `userAgent` é o cabeçalho `user-agent`, cortado em 512 caracteres (é o que o cliente declara); o `ip` é o `request.ip`, que o adapter já resolve com `trustProxy` (`apps/api/src/configure-app.ts`). Campo ausente não entra no objeto.
- `apps/api/src/app.module.ts`: `session.metadata: sessionMetadata` no `AuthenticationModule.forRootAsync`. Se o `lint:arch` recusar o import desse arquivo pelo `app.module.ts`, a função passa para um arquivo público de `auth`.
- Hoje só o login abre sessão (`auth.service.ts`, `signIn` em `login`); o `register` não abre, e o web faz o login em seguida. Com a opção no módulo, qualquer `signIn` futuro grava igual. `rotateSession()` conserva o `metadata`, então a troca de senha não o perde.
- Sem migration: a coluna `metadata` existe (`apps/api/src/auth/sessions.table.ts`), e o `DrizzleSessionStore` já a grava e lê.

**Feature `account`** (`apps/api/src/account/`)

- `user-agent.ts` (novo): `readUserAgent(userAgent: unknown): { browser: string | null; os: string | null }`, função pura, sem biblioteca (veja Ações ⚠️). Reconhece, nesta ordem, o navegador: Edge (`Edg/`), Opera (`OPR/`), Firefox (`Firefox/`, `FxiOS/`), Chrome (`Chrome/`, `CriOS/`), Safari (`Safari/` com `Version/`); e o sistema: iPhone, iPad, Android, Windows, ChromeOS (`CrOS`), macOS (`Macintosh`), Linux. O que não casar é `null`, cada campo por si. Entrada que não é string dá os dois `null`.
- `account.mapper.ts` (novo): `sessionResponseSchema` (`id`, `current`, `browser`, `os`, `createdAt`, `lastActiveAt`) e `sessionListResponseSchema` (`{ items }`), com `.meta({ id, example })`; `toSessionResponse(session, currentId)` lista os campos um a um e chama `readUserAgent(session.metadata?.userAgent)`. O IP, o user agent e o resto do `metadata` nunca passam pelo mapper.
- `account.errors.ts` (novo): `CurrentSessionError extends BadRequestException` (`current_session`) e `SessionNotFoundError extends NotFoundException` (`session_not_found`).
- `account.schemas.ts`: `sessionIdSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/)` (SHA-256 em base64url, o ID do pacote; Q-04-003), para o `:sessionId`.
- `account-sessions.service.ts` (novo), sobre o `SessionService` do pacote, que o módulo global já provê (como o `SignInService` em `auth.service.ts`):
  - `list(userId, currentId)`: `sessions.list(userId)` (só as vivas), a da requisição primeiro e as outras por `lastActiveAt` decrescente;
  - `end(userId, currentId, sessionId)`: `sessionId === currentId` lança `CurrentSessionError`; `sessions.revoke(sessionId, { userId })` falso lança `SessionNotFoundError` (o pacote já responde falso para a de outra conta, a que terminou e a que não existe);
  - `endOthers(userId, currentId)`: `sessions.revokeAll(userId, { except: currentId })`.
- `account-sessions.controller.ts` (novo): `@Controller('users/me/sessions')`, `@ApiCookieAuth()`, as três rotas com `@Can.Anyone()`; o ID da sessão da requisição vem de `@CurrentSession()`. `GET` com `@ApiOkResponse({ standardSchema })`; os dois `DELETE` com `@HttpCode(204)` e `@ApiNoContentResponse`; os erros declarados como nas rotas vizinhas.
- `account.module.ts`: acrescenta o controller e o service. É o arquivo que a `05-api-exclusao` também muda (`breakdown.md`, Pontos de conflito): só acrescente linhas.

**Web e API falsa**

- `pnpm generate`.
- `apps/web/test/fake-api.ts`: a `FakeSession` ganha `id` (43 caracteres em base64url), `browser`, `os`, `createdAt` e `lastActiveAt`; as três rotas e o controle `POST /__sessions` do contrato, num bloco marcado `(04-api-sessoes)`, com as linhas no comentário do topo. Nenhuma tela muda.

**Fica para a `integrate`:** o catálogo (`current_session`, `session_not_found`) em `pipeline-http.md`, as sessões em `autenticacao.md` e no documento da feature `account`.

## Passos

1. **Aceitação, em `apps/api/test/account-sessions.e2e-spec.ts`**, um teste por cenário, com o ID e `(005-conta-redesign)` no nome. As sessões com navegador nascem pela rota `POST /auth/login`, com os cabeçalhos `User-Agent` e `X-Forwarded-For` (app criado com `http: { trustProxy: ... }`, como em `http-pipeline.e2e-spec.ts`); o cookie sai de `cookieOf` (`apps/api/test/create-test-app.ts`).
   - `CA-10`: A com o user agent do Chrome no Windows do contrato, B com um que a API não reconhece; a lista pedida pela B traz as duas, a B primeiro, com os valores do cenário; a resposta passa no `sessionListResponseSchema` e nenhum item tem outra chave além das seis; a linha da sessão A no banco tem o `userAgent` e o `ip` enviados.
   - `CA-11`: 204 sem corpo; o cookie da B recebe 401 e o da A, 200.
   - `CA-12`: 404 `/problems/session_not_found` e a Bia segue com 200; 400 `/problems/current_session` e a Ana segue com 200.
   - `CA-13`: três sessões; 204; a lista traz só a da A, e os cookies da B e da C recebem 401.

   Rode e veja os quatro falharem com 404 na rota que não existe, antes de implementar.
2. **Os outros casos do contrato**, no mesmo arquivo: `sessionId` fora do formato → 400 `validation_error`; ID bem formado que não existe → 404; sem sessão → 401 nas três rotas; sessão criada por `sessionCookie` (sem `metadata`, como uma anterior à entrega) → `browser` e `os` `null`.
3. **Unitários:**
   - `user-agent.spec.ts`: um user agent real de cada navegador e sistema da lista; Edge e Opera não viram Chrome, Chrome não vira Safari; desconhecido, vazio e não string dão `null`.
   - `account-sessions.service.spec.ts`, com o `SessionService` falso: a ordem com três outras sessões de `lastActiveAt` diferentes, entregues fora de ordem (afirme a ordem de entrada e a de saída: `.mass-spec/context.md`, Lições); a própria sessão não chama `revoke`; `revoke` falso vira `SessionNotFoundError`; `endOthers` passa o `except`.
   - `session-metadata.spec.ts`: os dois campos, o corte em 512 e a ausência de cada um.
4. **Implementação, na ordem:** `session-metadata.ts` e o `app.module.ts`; `user-agent.ts`; os erros, o schema, o mapper, o service, o controller e o módulo. Ao fim: os passos 1 a 3 passam, menos o teste do OpenAPI.
5. **`pnpm generate`.** Ao fim, `test/openapi.e2e-spec.ts` passa.
6. **API falsa do web.** Ao fim, `pnpm lint` e `pnpm test` do web passam, e os e2e do web seguem iguais.
7. Checks e passos de qualidade (`.mass-spec/context.md`, Checks, Passos de qualidade e Lições), com as portas 3924 e 4924.

## Convenções

- **Listar e encerrar sessões pelo `SessionService`** (`list`, `revoke(sessionId, { userId })`, `revokeAll(userId, { except })`), sem consulta própria à tabela `sessions` (`.claude/skills/nestjs-auth/references/authentication.md`, Sessions).
- **O dono da sessão é conferido pelo `revoke`**, com o ID da URL passado direto; a de outra conta responde 404, não 403 (`node_modules/@nestjs/authentication/dist/session/session.service.d.ts`, `revoke`).
- **Rota de qualquer usuário autenticado** leva `@Can.Anyone()` (`apps/api/src/account/account-password.controller.ts`).
- **`apps/api/src/mail/templates/` não muda nem é reformatada** (`.prettierignore`).
- **Só o que o contrato lista sai na resposta** (`spec.md`, Limites, 🚫 do IP, do user agent e do token).
- **Commit.** `feat(account):`, sem `!`: as rotas são novas.

## Ações ⚠️ previstas

- **Ler o user agent sem biblioteca** (`spec.md`, Limites; `task.md`, Limites da task). Proposta: a função `readUserAgent` acima, de umas 30 linhas, com teste. A resposta só precisa do nome de cinco navegadores e sete sistemas, e o que ela não reconhece vira "Dispositivo desconhecido" no web. A alternativa é uma dependência nova: `bowser` (MIT) ou `ua-parser-js` (a versão 2 é AGPL; a 1, MIT), que reconhecem mais navegadores ao custo de uma dependência a manter. Aprovado o plano, vale a função; a biblioteca só entra se você pedir.
