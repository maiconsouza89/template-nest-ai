# Brief — template-nest-ai

> Data: 2026-12-01 · Status: aprovado
> Documento de apoio à construção do template. Será removido quando o template virar produto.

## 1. Problema

Começar uma API NestJS de verdade exige dezenas de decisões transversais antes da primeira feature: validação, banco, autenticação, formato de erro, logs, testes, deploy. Quando o desenvolvimento é feito por agentes de IA, cada decisão em aberto vira um ponto em que o agente improvisa e erra de um jeito que passa nos testes (login que vaza quais emails existem, `null` que chega ao banco, rate limit compartilhado por todos, `save()` que ressuscita registro apagado).

## 2. Objetivo

Um **starter opinativo para APIs REST reais em NestJS**, desenhado para ser desenvolvido por agentes de IA: o agente encontra os padrões já aplicados (infraestrutura pronta e uma feature de referência completa) e os copia, em vez de decidir de novo a cada projeto. `AGENTS.md`, skills oficiais do Nest, fluxo de entrega e `docs/` são os trilhos.

## 3. Público

- O autor, em projetos pessoais.
- Times pequenos que clonam o repositório (ou o usam como *template repository* no GitHub) e começam a primeira feature.
- O agente de IA, como desenvolvedor principal que segue os trilhos.

## 4. Princípios

- **Fontes, nesta ordem:** skills oficiais do Nest, Context7, documentação oficial na web.
- **Pacotes first-party do Nest** antes de libs de terceiros ou código próprio.
- **Um estilo por app** (uma lib de validação, um ORM, um formato de erro).
- **Arquitetura modular por feature e SOLID**, como descrito no `AGENTS.md`.
- **Versões travadas** para dependências pré-1.0 ou em release candidate.

## 5. Escopo

### Incluído

| Área | Entrega |
|---|---|
| Base | Nest 12, ESM, TypeScript 6, Node 26 LTS (`engines`, `.nvmrc`, `@types/node` 26), npm |
| HTTP | `NodeAdapter` (`@nestjs/platform-node`); REST + JSON |
| Configuração | `@nestjs/config` com env validado por Zod no boot; namespaces tipados (`registerAs`) |
| Validação | Zod 4 com `StandardSchemaValidationPipe` e `@Body/@Query/@Param({ schema })` |
| Banco | PostgreSQL 19; Drizzle 1.0 rc via `@nestjs/drizzle` e driver `pg`; migrations com `drizzle-kit` |
| Autenticação | `@nestjs/authentication`: cadastro, login, JWT bearer, refresh rotativo, verificação de email, reset de senha |
| Autorização | `@nestjs/authorization`: policy de dono em `tasks`, role `admin` para listar usuários |
| Email | `@nestjs/mail` com SMTP; templates pt-BR |
| Erros | RFC 9457 (Problem Details) num filtro global; exceções de domínio por categoria |
| Observabilidade | `ConsoleLogger` JSON com `redact`; log por requisição; `X-Request-Id` |
| Operação | `/health` e `/ready` (`@nestjs/terminus`), graceful shutdown, rate limit (`@nestjs/throttler`), `helmet`, CORS por allowlist, OpenAPI (`@nestjs/swagger`) |
| Entrega | Dockerfile multi-stage; `docker-compose` local; GitHub Actions; Dependabot |
| Arquitetura | dependency-cruiser com regras de fronteira, camadas e higiene checadas no lint e no CI |
| Features | `auth`, `users`, `tasks` (referência) |
| Licença | MIT |

### Fora do escopo (vira how-to em `docs/how-to/`)

- GraphQL, gRPC, WebSockets.
- Sessões por cookie e API keys.
- TOTP, magic link, login social/OIDC, IdP externo.
- Envio de email com garantia via `@nestjs/outbox`.
- Rate limit compartilhado em Redis (necessário com várias instâncias).
- Troca do logger para Pino.
- Internacionalização com `@nestjs/i18n`.
- Roles além de `user`/`admin` e bypass de admin em outros recursos.

### Fase futura

- **NestJS Observe** (`@nestjs/observe`): fora do código por enquanto; entra numa fase posterior com `npx @nestjs/observe link`.

## 6. Contrato da API

### Convenções

- **Prefixo e versão:** `/api/v1/...`. `/health`, `/ready` e `/docs` ficam fora do prefixo.
- **Idioma:** rotas, campos JSON e mensagens de erro em inglês.
- **IDs:** UUID v7 gerado pelo banco (`DEFAULT uuidv7()`), exposto como string. ID mal formado em `:id` responde **404**.
- **Datas:** ISO 8601 em UTC (`timestamptz`).
- **Paginação:** cursor. `?limit=&cursor=`, `limit` de 1 a 100 (padrão 20), resposta `{ items, nextCursor }`. Sem offset nem `COUNT(*)`.
- **Request ID:** aceita um `X-Request-Id` válido do cliente ou gera um; devolve no header e no corpo de erro.
- **OpenAPI:** Swagger UI em `/docs`, JSON em `/docs-json`, gerados a partir dos schemas Zod; ligado por `OPENAPI_ENABLED` (padrão `true` fora de produção, `false` em produção).

### Erros (RFC 9457)

- `Content-Type: application/problem+json`; corpo `{ type, title, status, detail, instance, requestId, errors? }`.
- Erros de validação em `errors: [{ path, message }]`.
- `type` no formato `/problems/<code>`, catalogado em `docs/reference/`.
- Um único filtro global cobre exceções do Nest (validação, guards 401/403, throttler 429) preservando headers (`WWW-Authenticate`, `Retry-After`) e responde 500 genérico para o inesperado, com log.
- **Exceções de domínio:** um `DomainError` abstrato com `code` e as categorias `NotFoundError` (404), `ConflictError` (409), `ForbiddenError` (403) e `BusinessRuleError` (422). Cada feature estende uma categoria (ex.: `TaskNotFoundError extends NotFoundError`); o filtro mapeia categoria → status, sem mudar quando um erro novo surge. Os services não conhecem HTTP.

### Rotas

| Rota | Status | Acesso |
|---|---|---|
| `POST /auth/register` (envia email de verificação) | 201 | pública |
| `POST /auth/login` | 200 | pública |
| `POST /auth/refresh` | 200 | pública |
| `POST /auth/logout` (revoga o refresh) | 204 | autenticada |
| `POST /auth/email/verify` (recebe `token`) | 200 | pública |
| `POST /auth/email/verification` (reenvio) | 202 | autenticada |
| `POST /auth/password/forgot` | 202 (igual para qualquer email) | pública |
| `POST /auth/password/reset` | 200 | pública |
| `GET /users/me` | 200 | autenticada |
| `GET /users` (cursor) | 200 / 403 | admin |
| `POST /tasks` | 201 | autenticada + email verificado |
| `GET /tasks` (`?status=`, cursor) | 200 | autenticada + email verificado |
| `GET /tasks/:id` | 200 / 404 | dono + email verificado |
| `PATCH /tasks/:id` | 200 / 404 | dono + email verificado |
| `DELETE /tasks/:id` | 204 / 404 | dono + email verificado |
| `GET /health` (liveness) · `GET /ready` (readiness, checa o banco) | 200 / 503 | pública |

Todas as rotas de negócio ficam sob `/api/v1`.

## 7. Domínio

### `users`

- Campos: `id`, `email` (único), `passwordHash`, `emailVerified`, `role` (`user` | `admin`, padrão `user`), `createdAt`, `updatedAt`.
- A role é lida do usuário carregado do banco a cada requisição, nunca do token.
- Primeiro admin: CLI `npm run users:promote -- <email>`. Sem `ADMIN_EMAIL` no boot e sem seed com senha fixa.

### `tasks` (feature de referência)

- Campos: `id`, `ownerId`, `title` (1–200), `description` (opcional, até 2000), `status` (`todo` | `doing` | `done`), `dueAt` (opcional), `createdAt`, `updatedAt`.
- Queries sempre filtradas por dono: a task de outro usuário responde 404.
- Exige email verificado (`@Authenticate({ verifiedEmail: true })`, 403 `email_unverified`).
- Admin **não** enxerga tasks de outros usuários (sem `before()` global nas policies).
- Demonstra: schema Zod com enum e datas, PATCH parcial que rejeita `null`, cursor, filtro por query, 404 por dono, 409 por violação de unicidade, mapper de resposta, repositório atrás de token.

## 8. Autenticação e email

- **Tokens:** JWT bearer HS256, segredo de 32+ bytes vindo do env. Access token de 15 min; refresh rotativo de 30 dias; ambos configuráveis por env. Refresh reutilizado revoga a família inteira.
- **Armazenamento:** refresh tokens e tokens de email no PostgreSQL via store Drizzle (`AuthenticationStorage.registerSource`), validado pelos testes de contrato do pacote. Em produção o módulo recusa store em memória.
- **Senha:** 12 a 128 caracteres, sem regra de mistura de caracteres (NIST SP 800-63B). Regra aplicada só no cadastro e no reset, nunca no login. Hash com `PasswordHasher` (scrypt); login com tempo constante para email inexistente.
- **Email não verificado:** o login funciona; só `tasks` exige verificação.
- **Verificação:** link de uso único, 24 h, confirmado por POST (scanners seguem GET).
- **Reset:** link de uso único, 1 h; `forgot` responde 202 no mesmo tempo para qualquer email; `reset` derruba sessões e refresh tokens da conta.
- **Envio:** direto pelo mailer (3 tentativas com backoff). Mailpit no `docker-compose` em dev; transporte em memória nos testes.

## 9. Requisitos não funcionais

- **Segurança HTTP:** `helmet`; CORS por allowlist em `CORS_ORIGINS` (vazia por padrão); limite de body de 100 kB; `trustProxy` configurável por env.
- **Rate limit:** `@nestjs/throttler` em memória, global, 100 req/min por usuário (ou IP, se anônimo), registrado depois da autenticação; limite mais apertado em `register` e `login`.
- **Logs:** `ConsoleLogger` em JSON em produção (legível em dev), com `redact` de `password`, `authorization`, `refreshToken` e `token`. Middleware próprio grava uma linha por requisição: método, rota, status, duração, `requestId`, `userId`.
- **Shutdown e deploy:** `enableShutdownHooks()`; health responde 503 durante o encerramento; `keepAliveTimeout` maior que o do load balancer; escuta em `0.0.0.0:$PORT`.
- **Migrations:** SQL gerado por `drizzle-kit generate` e versionado; em produção rodam como passo de release, antes de subir as instâncias, nunca no boot. Localmente e nos testes, `npm run db:migrate`.

## 10. Arquitetura

```
src/
  main.ts            # cria a app com NodeAdapter e chama configureApp
  configure-app.ts   # pipes, filtro, prefixo, versão, helmet, CORS (compartilhado com os testes)
  app.module.ts      # só compõe módulos e providers globais
  config/            # schema Zod do env, namespaces tipados
  database/          # Drizzle, schema, conexão
  http/              # filtro RFC 9457, DomainError e categorias, request ID, log de requisição
  mail/              # transporte e templates
  health/            # /health e /ready
  auth/              # rotas de autenticação, providers, store de tokens, handlers de email
  users/             # /users/me, /users (admin), policy, repositório, CLI users:promote
  tasks/             # feature de referência
drizzle/             # migrations SQL
```

- Um módulo por feature; módulos pequenos de infraestrutura; sem `SharedModule`/`CommonModule`; sem `@Global()` em features.
- Controller só HTTP; service com regras (lança exceções de domínio); repositório com as queries, injetado por token; mapper de resposta por recurso.
- Schemas em `<feature>.schemas.ts`; tabelas Drizzle em `<feature>.table.ts`; erros de domínio em `<feature>.errors.ts`; store de tokens em `*.store.ts`; testes ao lado do código.

### Regras de arquitetura (dependency-cruiser)

A arquitetura conceitual é verificada desde o primeiro commit com o **dependency-cruiser** (18.x), configurado em `.dependency-cruiser.cjs` com `tsConfig` e `tsPreCompilationDeps: true` (conta também `import type`). Todas as regras têm `severity: 'error'` e não há baseline de violações conhecidas.

**Fronteira entre features** (`auth`, `users`, `tasks` e as futuras): uma feature só importa de outra os arquivos públicos:

- `*.module.ts`;
- `*.service.ts` (o que o módulo exporta);
- `*.table.ts` (tabelas Drizzle, para ler a tabela de outra feature sem importar o módulo);
- `*.errors.ts`.

Repository, controller, policy, schemas e mappers são privados da feature. Não há barrels.

**Camadas:**

1. Controller não importa repository, `*.table.ts`, `drizzle-orm` nem `pg`.
2. Service não importa controller, `drizzle-orm`, `pg` nem tipos HTTP (`@nestjs/platform-*`); depende do repositório pela interface e pelo token.
3. Repository não importa service nem controller.
4. `*.errors.ts` não importa nada de `@nestjs/*`.
5. `drizzle-orm` e `pg` só em `database/`, `*.repository.ts`, `*.table.ts` e `*.store.ts`.
6. Módulos de infraestrutura (`config`, `database`, `http`, `mail`, `health`) não importam features.

**Higiene:**

1. `no-circular`.
2. `no-orphans` (exceto `main.ts`, specs, arquivos de configuração e CLI).
3. `not-to-unresolvable`.
4. Código de produção não importa `devDependencies`, `*.spec.ts` nem helpers de teste.
5. `vitest`, `@electric-sql/pglite` e `@testcontainers/*` só em testes.
6. `class-validator` e `class-transformer` proibidos (Zod em toda a validação).
7. `no-non-package-json` e `no-deprecated-core`.

**Execução:**

- `npm run lint:arch` (`depcruise src test`), chamado por `npm run lint` e num passo próprio do CI, que reprova o PR.
- `npm run arch:graph` gera um diagrama Mermaid recolhido por pasta (sem depender do Graphviz) em `docs/reference/`, como mapa da arquitetura. O CI não verifica se o diagrama está atualizado.

## 11. Qualidade

### Pirâmide de testes (Vitest 5, um projeto por camada)

| Camada | Script | O que cobre | Banco |
|---|---|---|---|
| Unit (base) | `npm test` | policies, mappers, regras dos services com repositório mockado | nenhum |
| Integration | `npm run test:int` | repositórios Drizzle com SQL real, store de tokens com testes de contrato, services com policies reais | PGlite |
| E2E (topo) | `npm run test:e2e` | contrato HTTP: caminho feliz e erro principal por rota, login pela rota real, formato RFC 9457 | PGlite |
| Concorrência | `npm run test:concurrency` | corridas: cadastro simultâneo com mesmo email, refresh reutilizado em paralelo, transações | `postgres:19` via Testcontainers |

- PGlite 0.6 roda PostgreSQL 19.0 (mesma versão da produção), em processo e sem Docker; migrations aplicadas num banco modelo e cada arquivo de teste recebe o seu via `CREATE DATABASE ... TEMPLATE`.
- PGlite tem conexão única, por isso a suíte de concorrência roda contra um PostgreSQL real: um container por execução (`globalSetup` + `provide/inject`), `withReuse()` localmente.
- Sem meta mínima de cobertura; `npm run test:cov` gera relatório.

### Ferramentas e fluxo

- oxlint, Prettier, type-check no build, dependency-cruiser (`lint:arch`).
- Conventional Commits em inglês; branch padrão `main` (renomear `master`).
- GitHub Actions: lint, regras de arquitetura, build, os quatro níveis de teste, `docker build`.
- Dependabot semanal para npm, GitHub Actions e imagem Docker.
- Fluxo de entrega do `AGENTS.md`: `/simplify`, `/code-review`, `/documentation-writer`.

### Idioma

- Código, identificadores, rotas, campos e mensagens da API em inglês.
- Documentação em `docs/` e templates de email em pt-BR.

## 12. Ambiente local

- `docker-compose` com `postgres:19` e Mailpit; a app roda com `npm run start:dev`.
- `.env.example` com todas as variáveis; o boot falha se faltar alguma obrigatória.

## 13. Riscos aceitos

| Risco | Mitigação |
|---|---|
| `@nestjs/authentication` 0.1.x (criado em set/2026) e `@nestjs/authorization` 0.1.x | versões travadas; testes de contrato do store; Dependabot |
| `@nestjs/drizzle` 0.0.2 e `drizzle-orm`/`drizzle-kit` 1.0 rc | versões travadas; repositório atrás de token limita o impacto de uma troca |
| `@nestjs/mail` 0.0.2 | versão travada; transporte em memória nos testes |
| PostgreSQL 19.0 recém-lançado (nov/2026) | acompanhar as versões menores; sem dados em produção ainda |
| PGlite não testa concorrência | suíte de concorrência contra PostgreSQL real |
| `helmet` no `NodeAdapter` | a doc de performance do Nest lista `helmet` como compatível; confirmar na implementação |

## 14. Decisões que viram ADR

Registrar em `docs/adr/` (skill `adr-writer`), com o motivo escrito direto:

1. `NodeAdapter` em vez de Express.
2. Zod em toda a validação (env, requests, OpenAPI).
3. PostgreSQL 19 + Drizzle (rc) atrás de repositório com token.
4. `@nestjs/authentication` + `@nestjs/authorization` com JWT bearer e refresh rotativo no banco.
5. RFC 9457 com exceções de domínio por categoria.
6. Pirâmide de testes com PGlite e suíte de concorrência em PostgreSQL real.
7. `ConsoleLogger` em vez de Pino.
8. Regras de arquitetura verificadas com dependency-cruiser (fronteiras por arquivos públicos, camadas, higiene).

## 15. Critérios de pronto

- `npm run build`, lint (incluindo `lint:arch` sem violações) e os quatro níveis de teste passam localmente e no CI.
- A app sobe com `NODE_ENV=production` e env válido; falha no boot com env inválido.
- `/health`, `/ready`, `/docs` e todas as rotas da seção 6 respondem como especificado, incluindo erros em RFC 9457, 401/403/404/409/422/429.
- Imagem Docker construída e encerrando limpo com `SIGTERM`.
- `docs/` (Diátaxis, ADRs, CHANGELOG, glossário) descreve o que existe, sem citar este brief.
- Uma feature nova pode ser criada copiando `tasks/` sem decidir nada do que está neste brief.
