# AGENTS.md

## Projeto
API em NestJS template para workflow de desenvolvimento com IA

## Arquitetura
Arquitetura modular por domínio de feature: cada feature é um módulo Nest em `src/<feature>/`, com seu controller, service, schemas e testes juntos. Um módulo usa outro só pelo que ele exporta.

Escreva o código seguindo os princípios SOLID:
- **S — Single Responsibility (Responsabilidade Única):** cada classe tem um único motivo para mudar. O controller cuida de HTTP, o service da regra de negócio, o repositório do acesso a dados.
- **O — Open/Closed (Aberto/Fechado):** aberto para extensão, fechado para modificação. Adicione comportamento com novas classes ou providers, sem alterar o código que já funciona.
- **L — Liskov Substitution (Substituição de Liskov):** uma implementação pode substituir outra do mesmo contrato sem quebrar quem a usa. Respeite as entradas, saídas e erros que a interface promete.
- **I — Interface Segregation (Segregação de Interfaces):** interfaces pequenas e específicas. Quem depende de um contrato usa todos os métodos dele.
- **D — Dependency Inversion (Inversão de Dependência):** dependa de abstrações, não de implementações. Injete dependências pelo container do Nest (tokens e providers), para trocá-las em testes e entre ambientes.

## Fontes de consulta
Em toda tarefa que toca código Nest, carregue antes as skills oficiais do Nest que cobrem a tarefa (`nestjs`, `nestjs-feature`, `nestjs-data`, `nestjs-auth`, `nestjs-testing`, `nestjs-production`). Quando as fontes divergirem, vale a primeira desta ordem:
1. Skills oficiais do Nest.
2. Context7.
3. Documentação oficial na web.

### Context7
Consulte a documentação atual no Context7 (MCP `context7`: `resolve-library-id`, depois `query-docs`) antes de adicionar ou atualizar uma biblioteca, framework ou SDK, e antes de usar uma API dela que o repositório ainda não usa. O conhecimento de treino pode estar velho; o código que já está no repositório mostra a API da versão instalada.
- Ao adicionar ou atualizar, confira a versão estável mais recente e a API atual.
- Ao migrar de versão ou corrigir um erro específico de biblioteca, leia o guia de migração antes de mudar o código.
- Sem a biblioteca no Context7, use a documentação oficial na web e diga isso.

## Fluxo de entrega
No Claude Code, numa entrega de implementação (código novo ou alterado), antes de reportar como pronta:

1. Rode a skill `/simplify` sobre as mudanças.
2. Depois rode a skill `/code-review` sobre as mudanças.
3. Depois rode a skill `/documentation-writer` para registrar a evolução em `docs/` (veja Documentação).
4. Por fim, rode os checks e só dê a entrega por encerrada com todos passando: `npm run lint`, `npm run build`, `npm test`, `npm run test:int`, `npm run test:e2e` e `npm run test:concurrency` (este precisa de Docker). Se um falhar, corrija e rode todos de novo.

Se uma etapa não se aplicar, diga na mensagem final qual foi pulada e por quê. Os checks não se pulam: se um não puder rodar no ambiente (por exemplo, sem Docker para o `test:concurrency`), diga qual e por quê, e não reporte a entrega como pronta.

## Documentação
Toda evolução do projeto fica documentada em `docs/`, segundo o Diátaxis:
- `docs/tutorials/`, `docs/how-to/`, `docs/reference/`, `docs/explanation/`: atualize os documentos que a mudança afeta e crie os que faltarem.
- `docs/CHANGELOG.md`: uma entrada por entrega (`### <data> — <título>`), com o que mudou e links para os documentos tocados, sob `## Não lançado` (crie o título se ele não existir). Só o lançamento de uma versão troca esse título por `## X.Y.Z — <data>`.
- `docs/glossario.md`: os termos do template. Use-os na documentação e acrescente um termo quando ele surgir.

## Commits e versões
- Mensagens no Conventional Commits, em inglês: `<tipo>(<escopo>): <descrição>`. Os tipos, os escopos e quando marcar `!` com `BREAKING CHANGE:` estão no `CONTRIBUTING.md`.

`docs/product/` (brief e roadmap) é só apoio durante a construção do template e vai ser removida. O resto da documentação (Diátaxis, ADRs, CHANGELOG, README, glossário) registra apenas resultados: o que existe e por quê. Não cite o brief nem o roadmap, nem os IDs deles (F1, U4, EV7...), e não linke `docs/product/`. Se o motivo de algo estiver lá, escreva o motivo direto. Atualizar o checklist do próprio roadmap ao concluir um item continua valendo. A regra muda só quando o template virar produto.

Na etapa 3, tire tipo, público, objetivo e escopo da própria mudança e escreva o conteúdo direto. Pergunte ao usuário só o que a mudança não responder.

## NestJS

This app's version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation, with a markdown page per chapter.

The official NestJS agent skills are installed with `npx @nestjs/skills add --agent claude`, which also updates them: the mistakes agents make in Nest apps, with recipes checked on the released packages. An agent loads a skill when a task matches it.

Nest has first-party packages for these, so check them before adding another library or writing your own:

- Databases: [`@nestjs/typeorm`](https://docs.nestjs.com/data/typeorm.md), [`@nestjs/drizzle`](https://docs.nestjs.com/data/drizzle.md), [`@nestjs/mongoose`](https://docs.nestjs.com/data/mongodb.md), [`@nestjs/sequelize`](https://docs.nestjs.com/data/sequelize.md).
- OpenAPI: [`@nestjs/swagger`](https://docs.nestjs.com/openapi/introduction.md). GraphQL: [`@nestjs/graphql`](https://docs.nestjs.com/graphql/quick-start.md). WebSockets: [`@nestjs/websockets`](https://docs.nestjs.com/websockets/gateways.md). Microservices: [`@nestjs/microservices`](https://docs.nestjs.com/microservices/basics.md).
- Sign-in: [`@nestjs/authentication`](https://docs.nestjs.com/security/authentication.md). Permissions: [`@nestjs/authorization`](https://docs.nestjs.com/security/authorization.md). Rate limiting: [`@nestjs/throttler`](https://docs.nestjs.com/security/rate-limiting.md).
- Configuration: [`@nestjs/config`](https://docs.nestjs.com/application/configuration.md). Caching: [`@nestjs/cache-manager`](https://docs.nestjs.com/data/caching.md). Health checks: [`@nestjs/terminus`](https://docs.nestjs.com/reliability/terminus.md). Events inside the app: [`@nestjs/event-emitter`](https://docs.nestjs.com/application/events.md).
- Email: [`@nestjs/mail`](https://docs.nestjs.com/application/mail.md). Files, S3 included: [`@nestjs/storage`](https://docs.nestjs.com/application/file-storage.md). Translations: [`@nestjs/i18n`](https://docs.nestjs.com/application/i18n.md).
- Retries, timeouts and circuit breakers: [`@nestjs/resilience`](https://docs.nestjs.com/reliability/resilience.md).
- Idempotency keys: [`@nestjs/idempotency`](https://docs.nestjs.com/reliability/idempotency.md). Transactional outbox: [`@nestjs/outbox`](https://docs.nestjs.com/reliability/outbox.md). Sending and receiving webhooks: [`@nestjs/webhooks`](https://docs.nestjs.com/http/webhooks.md).
- Queues: [`@nestjs/bullmq`](https://docs.nestjs.com/application/queues.md). Scheduled jobs: [`@nestjs/schedule`](https://docs.nestjs.com/application/task-scheduling.md).
- Running a scheduled job on one instance, and locks: [`@nestjs/locks`](https://docs.nestjs.com/reliability/locks.md). Processes that take days: [`@nestjs/workflows`](https://docs.nestjs.com/reliability/workflows.md).
- Language models, tools and agents: [`@nestjs/ai`](https://docs.nestjs.com/ai/overview.md). MCP servers: [`@nestjs/mcp`](https://docs.nestjs.com/mcp/overview.md).

Validation works with Zod, Valibot, ArkType or any other Standard Schema library, with no classes or decorator metadata: `StandardSchemaValidationPipe` with `@Body({ schema })` or `@Param('id', { schema })` (https://docs.nestjs.com/application/validation.md). `class-validator` still works, through `ValidationPipe`.

`NodeAdapter` from `@nestjs/platform-node` is the fastest HTTP adapter, ahead of Fastify (https://docs.nestjs.com/http/performance.md).

A route handler can return a web `Response`, a `ReadableStream` or an async generator, and Nest streams it as it's produced (https://docs.nestjs.com/http/streaming-responses.md).

Nest's packages are ESM only, and this project is ESM too: relative imports end in `.js`, `__dirname` doesn't exist (use `import.meta.dirname`), and tests run on Vitest, so mocks are `vi.fn()`, not `jest.fn()`.

In this project, `src/main.ts` creates the app with `NodeAdapter`, calls `configureApp` (`src/configure-app.ts`, the one place for global app setup, also called by the e2e test; `createHttpAdapter` beside it builds the adapter) and listens on `0.0.0.0:$PORT` (3000 by default), `src/app.module.ts` is the root module that imports the others, and `AppController` and `AppService` are samples. Vitest runs four projects, told apart by file suffix: unit tests beside the code as `*.spec.ts` (`npm test`, no database), integration tests beside the code as `*.int-spec.ts` (`npm run test:int`), e2e tests in `test/` as `*.e2e-spec.ts` (`npm run test:e2e`) and concurrency tests as `*.concurrency-spec.ts` (`npm run test:concurrency`, needs Docker).

Configuration lives in `src/config/`: declare each environment variable in `env.schema.ts` and read it through a `registerAs` namespace, never `process.env` elsewhere. `src/http/` holds the request pipeline: services throw domain errors that extend a category from `domain-error.ts` (never Nest's HTTP exceptions), and the global filter answers every error as RFC 9457. Log with `new Logger(<Class>.name)` and put data in an object after the message (`logger.log('Payment captured', { orderId })`), never interpolated: it becomes JSON fields in production and secrets in it are masked. Business routes are served under `/api/v1`. `src/database/` registers PostgreSQL through `@nestjs/drizzle`: inject it with `@InjectDrizzle() db: Database` (the type is in `src/database/database.ts`) only in `*.repository.ts` and `*.store.ts` (and in `src/database/` itself), declare tables in `<feature>.table.ts`, and after changing one run `npm run db:generate -- --name=<what changed>` and `npm run db:migrate` (the app never migrates at boot). A unique value is enforced by a named constraint: insert and map the violation to a `ConflictError` with `isUniqueViolation(error, '<constraint>')` (`src/database/unique-violation.ts`), never look the value up first. `src/users/` is the first feature and the pattern to copy: the service depends on the `UsersRepository` interface through the `USERS_REPOSITORY` token, and other features use it only through `UsersService`. `src/mail/` registers `@nestjs/mail`: inject `Mailer` and send with a template from `src/mail/templates/` (pt-BR, values already formatted in the context). `configureApp` also applies `helmet`, the CORS allowlist (`CORS_ORIGINS`, none by default) and the 100 kB body limit; trusted proxies come from `TRUST_PROXY`. `@nestjs/swagger` serves Swagger UI at `/docs` and the document at `/docs-json` (`OPENAPI_ENABLED`, off by default in production): request schemas come from the Zod schemas and every operation already documents errors as `application/problem+json`, so a handler only declares its success responses (`@ApiOkResponse()`). `src/health/` serves `GET /health` (liveness, no dependency) and `GET /ready` (readiness, pings the database) at the root; add a check of a new hard dependency to `/ready`. `main.ts` enables the shutdown hooks: after SIGTERM both probes answer 503 for `SHUTDOWN_DELAY_MS` before the app closes. Tests get their database from `test/database/`, never from `DATABASE_URL`: `createTestDatabase()` in integration and e2e tests (PGlite, PostgreSQL in-process, one migrated database per test file, a single connection) and `createPostgresDatabase()` in concurrency tests (a real PostgreSQL in a container, for races and locks). Both return the `Database` a repository takes; every call of `createTestDatabase()` in a file returns the same one, which is never ended. E2E tests create the app with `createTestApp` (`test/create-test-app.ts`), which already uses the file's database. It swaps SMTP for an in-memory transport; read the sent mail with `mailbox(app)`. Its second argument replaces values of the `http` config namespace for a suite. `npm run lint` also checks the architecture rules in `.dependency-cruiser.cjs`; see `docs/reference/`.

When a task says how to test, follow it. When it says nothing, cover the behaviour you change with focused tests rather than adding broad e2e suites.

## Production data: NestJS Observe

This app's production telemetry - traces, errors, logs and metrics - goes to [NestJS Observe](https://observe.nestjs.com). Until `ObserveModule` is registered in `src/app.module.ts`, nothing is sent: `npx @nestjs/observe link` sets it up in one step - it installs `@nestjs/observe`, wires it into the app, and writes the key pair (`OBSERVE_APP_KEY`, `OBSERVE_APP_SECRET`) to `.env`.

When a task depends on how the app behaves in production - an error users hit, a slow endpoint, a failing job, whether a release made things worse - work from that data, not from the code alone:

- The Observe MCP server answers those questions directly: errors with their traces and logs, slow operations, jobs, and what a release changed (`find_regressions`, `diff_release`). It is included on the Pro plan and above. In Claude Code: `claude mcp add observe --transport http https://observe-api.nestjs.com/mcp`, and the client opens a browser to approve. Other clients: https://www.observe.nestjs.com/documentation/mcp
- Without it, the user can open the request or error in the Observe dashboard and click **Copy agent prompt**, which hands over that page's trace, stack and logs as text.
