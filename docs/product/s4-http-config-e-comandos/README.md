# S4 · HTTP, config e comandos

- **Depende de:** S3
- **Decisões:** Q9, Q11, Q12, Q13, Q14, Q18, Q20, e Q2 e Q7 nos arquivos tocados
- **Escopo do commit:** `app`, `config`, `http`, `database`, `health`, `mail` e `users` (um commit por assunto, se ajudar a revisão)

## Objetivo

Deixar a infraestrutura com a forma das docs oficiais e o ajuste fino dentro do código. Quem conhece `@nestjs/config`, `@nestjs/throttler`, `@nestjs/swagger` e `@nestjs/terminus` deve entender cada arquivo sem ler explicação nossa.

## Escopo

**Configuração (Q9)**
- `env.schema.ts`:
  - saem `KEEP_ALIVE_TIMEOUT_MS`, `SHUTDOWN_DELAY_MS`, `ACCESS_TOKEN_TTL` e `REFRESH_TOKEN_TTL`;
  - saem as validações de CIDR e IP do `TRUST_PROXY`, de origem do `CORS_ORIGINS` e o refine que cruza os TTLs (Q2). As duas variáveis viram uma lista separada por vírgula, e o `TRUST_PROXY` aceita também `true`/`false`;
  - o `OPENAPI_ENABLED` vira um booleano simples, com default `false` em produção;
  - ficam 11 variáveis.
- As constantes:
  - o keep-alive de 65 s, em `configure-app.ts`;
  - o atraso de encerramento (5 s em produção, 0 fora dela), em `health.module.ts`;
  - as durações dos tokens (access 15 m, refresh 30 d, família 90 d, verificação 24 h, reset 1 h), juntas em `auth.config.ts`.
- Um parse só: o schema é aplicado uma vez por processo, e os namespaces `registerAs` leem esse resultado.
- `.env.example`, `docker-compose.yml`, o `test.env` de `vitest.config.ts` e o `Dockerfile` (se citar alguma das variáveis) acompanham.

**Prefixo das rotas (Q20)**
- `app.setGlobalPrefix('api', { exclude: ['health', 'ready'] })` e `app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })`. As URLs não mudam.

**Rate limit (Q11)**
- `ThrottlerModule.forRoot({ throttlers: [{ ttl: 60_000, limit: 100 }], getTracker })`, com o tracker da skill. Sem `generateKey`, então o contador é por rota e por cliente.
- `@Throttle({ default: { limit, ttl } })` direto nas rotas de autenticação. Saem `@RateLimited`, o `normalizeIp` e o aviso de `TRUST_PROXY` no `onModuleInit`.
- O `ThrottlerGuard` com `useExisting` fica.

**Log por requisição (Q12)**
- `request-log.middleware.ts` vira um `res.on('finish')`, com método, rota, status, duração, request ID e id do usuário. O nível é `error` para 5xx e `log` para o resto.
- Saem `expected-unavailable.exception.ts`, o `markExpectedFailure` e o wrapper `check()` do `HealthController`.

**OpenAPI (Q13)**
- Sai o `standardSchemaConverter`. Ficam o `operationIdFactory` e o componente `ProblemDetails`, cada um com um comentário de uma linha.

**Pipe de validação (Q14)**
- Sai o `MAX_ISSUES`. Ficam o `exceptionFactory` e o override que põe o nome do parâmetro no `path`.

**Comandos (Q18)**
- `db:migrate:release`: um script curto. Lê o `DATABASE_URL` pelo `envSchema`, sem subir o Nest, mantém o `pg_advisory_lock` e sai com código 1 se der erro. O spec sai.
- `users:promote`: sobe o contexto Nest com config, banco e users e chama `UsersService.promoteToAdmin`. Saem o `connect` injetado, o mapa de códigos de saída e o spec.

**Casos raros que saem (Q2)**
- `DatabaseProbe.ping`: fica só o `SELECT 1`, sem desembrulhar o `AggregateError`.
- `src/database/connection.ts`: a constante vai inline para onde é usada.
- `mail.module.ts`: sai o `retry` escrito por extenso. Os timeouts de SMTP ficam.
- `configure-app.ts`: o `useBodyParser` com `100kb` sai se só repetir o default do adaptador.

**Fica, com comentário de uma linha**
- `main.ts`: `enableShutdownHooks` com `SIGTERM`/`SIGINT` e `useProcessExit`.
- `configure-app.ts`: o ajuste de CSP do helmet para o Swagger UI.

## Orientações

- **Config:** skill `nestjs-production`, seção *"Configuration and secrets"*, e `references/structure.md`, itens 18-20. Para o parse único, leia no Context7 ou na doc de `@nestjs/config` como o `validate` e o `load` se relacionam. O comentário atual de `validateEnv` diz que o `ConfigModule` só copia strings para o `process.env`. Confirme isso antes de escolher a forma.
- **Prefixo:** antes de trocar, rode o app e registre o que um `GET /qualquer` (fora de `/api`) responde hoje e depois. Se o formato do 404 fora de `/api` mudar, isso é esperado (Q20) e o e2e de `http-pipeline` passa a cobrir só rotas dentro de `/api`. Pare o servidor pelo PID (skill `nestjs`).
- **Rate limit:** skill `nestjs-production`, seção *"Rate limiting"*. Para os testes, `nestjs-testing` explica por que o guard precisa ser `useExisting`. Atenção: um throttler **nomeado** manda `Retry-After-<nome>`. Use o `default`.
- **Health:** skill `nestjs-production`, seção *"Health and readiness"*. O Terminus já responde 503 quando uma verificação falha. O filtro global formata esse 503 como problema, e a linha de log sai como `error` (Q12).
- **Body parser:** confira o default do `NodeAdapter` no código de `@nestjs/platform-node` antes de remover o `useBodyParser`. Se o default for diferente de `100kb`, a chamada fica.
- **Comandos:** a skill `nestjs-production` diz *"Apply migrations as a release step, not from every instance at boot"*. O lock fica porque o migrator do Drizzle não tem lock próprio (conferido em `drizzle-orm/node-postgres/migrator`). O `test/image/smoke.sh` já roda o `db:migrate:release` na imagem, e é ele que cobre o comando.

## Critérios de aceite

- [x] O `envSchema` tem 11 variáveis, e as quatro que saíram não aparecem em `.env.example`, `docker-compose.yml`, `vitest.config.ts`, `Dockerfile` nem `docs/`.
- [x] O schema do env é aplicado uma vez por processo.
- [x] `/api/v1/tasks`, `/health`, `/ready`, `/docs` e `/docs-json` respondem nos mesmos caminhos de antes.
- [x] Um cliente que passa de 100 requisições por minuto numa rota recebe 429 com `Retry-After`. As rotas de autenticação têm `@Throttle` com o limite próprio. Não existe `generateKey` nem `RateLimited` no código.
- [x] `src/http/expected-unavailable.exception.ts` não existe, e `request-log.middleware.ts` não exporta nada além do middleware.
- [x] `/ready` com o banco fora do ar responde 503 `application/problem+json`, e a linha de log da requisição sai como `error`.
- [x] O documento OpenAPI tem todas as rotas de antes, com os mesmos `operationId` e o componente `ProblemDetails`.
- [x] `npm run db:migrate:release` e `npm run users:promote -- <email>` funcionam na imagem de produção. `test/image/smoke.sh` passa.
- [x] `src/database/migrate.cli.spec.ts` e `src/users/users.cli.spec.ts` não existem.

## Documentação

- **Glossário:**
  - "Encerramento" e "Proxy confiável" são revisados, se citarem variáveis que saíram.
  - "Linha de requisição" é revisada, sem o nível `warn`.
- **Referência:** `configuracao.md`, `pipeline-http.md`, `inicializacao.md`, `limite-de-requisicoes.md`, `logs.md`, `openapi.md`, `saude.md`, `seguranca-http.md`, `email.md`, `banco-de-dados.md` e `imagem-docker.md`.
- **How-to:** `adicionar-variavel-de-ambiente.md`, `limitar-requisicoes-de-uma-rota.md` (com `@Throttle`), `promover-usuario-a-admin.md` e `rodar-a-imagem-de-producao.md`.
- **ADR:** nenhum novo. Se algum ADR citar uma variável que saiu, use a skill `adr-writer` para decidir entre nota e substituição.
