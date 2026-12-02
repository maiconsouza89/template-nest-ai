# Roadmap — template-nest-ai

> Data: 2026-12-01 · Base: [brief](brief.md)
> Documento de apoio à construção do template. Será removido junto com o brief.

## Como usar

- **Item = uma entrega verificável**, do tamanho de um PR. Os IDs são estáveis e nunca são reaproveitados. Item cancelado fica ~~riscado~~ e mantém o ID.
- **Fonte da verdade das dependências:** o campo `Depende de` de cada item. O grafo só desenha esse campo e só tem dependências reais ("não dá para fazer sem"), sem arestas transitivas.
- **Ondas:** os itens de uma mesma onda não dependem entre si e podem ser feitos em paralelo.
- **Status:** o item está concluído quando todos os critérios estão marcados e a Definição de pronto é atendida. Ao concluir, marque o nó no grafo (`class <ID> done`). Item em andamento leva `class <ID> doing`.
- **Prefixos:** F fundação · D dados e testes · M email · O operação · U usuários · A autenticação · T tasks · C entrega · R release.
- Rotas de negócio ficam sob `/api/v1` e são citadas aqui sem o prefixo.

## Definição de pronto (vale para todo item)

- `npm run build`, `npm run lint` (com `lint:arch`, quando já existir) e os testes dos níveis existentes passam.
- Comportamento novo coberto por testes no nível certo da pirâmide (§11 do brief).
- Fluxo de entrega do `AGENTS.md` rodado: `/simplify`, `/code-review`, `/documentation-writer`.
- `docs/` atualizado (Diátaxis, CHANGELOG, glossário), sem citar o brief nem este roadmap.
- Dependências pré-1.0 ou em release candidate instaladas com versão exata (sem `^`).
- Commits em Conventional Commits.

## Grafo

```mermaid
flowchart TD
  classDef done fill:#2e7d32,stroke:#1b5e20,color:#fff
  classDef doing fill:#f9a825,stroke:#f57f17,color:#000

  subgraph W1["Onda 1"]
    F1["F1 · Base do projeto"]
  end
  subgraph W2["Onda 2"]
    F2["F2 · Regras de arquitetura"]
    F3["F3 · Configuração validada"]
    F4["F4 · Pipeline HTTP e RFC 9457"]
  end
  subgraph W3["Onda 3"]
    D1["D1 · PostgreSQL + Drizzle"]
    M1["M1 · Email"]
    O1["O1 · Logs estruturados"]
    O3["O3 · Segurança HTTP"]
    O4["O4 · OpenAPI"]
  end
  subgraph W4["Onda 4"]
    D2["D2 · Pirâmide de testes"]
    O2["O2 · Health e shutdown"]
  end
  subgraph W5["Onda 5"]
    U1["U1 · Domínio de usuários"]
    C1["C1 · CI e Dependabot"]
  end
  subgraph W6["Onda 6"]
    A1["A1 · Cadastro, login e JWT"]
    C2["C2 · Imagem Docker"]
  end
  subgraph W7["Onda 7"]
    A2["A2 · Refresh e logout"]
    U2["U2 · Rotas de usuários"]
    O5["O5 · Rate limit"]
  end
  subgraph W8["Onda 8"]
    A3["A3 · Verificação de email"]
    A4["A4 · Reset de senha"]
  end
  subgraph W9["Onda 9"]
    T1["T1 · Feature tasks"]
  end
  subgraph W10["Onda 10"]
    R1["R1 · Template pronto v0.1.0"]
  end

  F1 --> F2 & F3 & F4
  F3 --> D1 & M1 & O1 & O3 & O4
  F4 --> O1 & O4 & O2 & U1
  D1 --> D2 & O2
  D2 --> U1 & C1
  F2 --> C1
  U1 --> A1
  C1 --> C2
  O2 --> C2
  A1 --> A2 & U2 & O5
  A2 --> A3 & A4
  M1 --> A3 & A4
  U2 --> T1
  A3 --> T1
  T1 & A4 & O1 & O3 & O4 & O5 & C2 --> R1

  class F1,F2,F3,F4,D1,M1,O1,O3,O4,D2,O2,U1,C1,A1,A2,U2,A3,O5,A4,T1,C2,R1 done

  %% Status: class F1 done  ·  class F2 doing
```

## Onda 1

### F1 — Base do projeto

- **Depende de:** —
- **Brief:** §5 Base, HTTP e Licença; §11 Ferramentas e fluxo
- [x] `.nvmrc` com 26, `engines.node` `>=26` e `@types/node` 26
- [x] `@nestjs/platform-express` e `@types/express` removidos; `main.ts` cria a app com `NodeAdapter` e escuta em `0.0.0.0:$PORT`
- [x] `src/configure-app.ts` concentra a configuração da app e é chamado por `main.ts` e pelo teste e2e
- [x] Vitest 5; `npm test` e `npm run test:e2e` passam
- [x] Arquivo `LICENSE` MIT e `"license": "MIT"` no `package.json`
- [x] Branch padrão renomeada de `master` para `main`
- [x] ADR: `NodeAdapter` em vez de Express
- [x] `CONTRIBUTING.md` com os tipos e escopos de commit e quando marcar `!` com `BREAKING CHANGE:`

## Onda 2

### F2 — Regras de arquitetura

- **Depende de:** F1
- **Brief:** §10 Regras de arquitetura
- [x] `.dependency-cruiser.cjs` com as regras de fronteira, camadas e higiene, todas `severity: 'error'` e sem baseline
- [x] `npm run lint:arch` roda `depcruise src test` e é chamado por `npm run lint`
- [x] Um import proibido de propósito (ex.: controller importando `drizzle-orm`) faz `lint:arch` falhar
- [x] `npm run arch:graph` gera o diagrama Mermaid em `docs/reference/`
- [x] ADR: regras de arquitetura verificadas com dependency-cruiser

### F3 — Configuração validada no boot

- **Depende de:** F1
- **Brief:** §5 Configuração; §12 Ambiente local
- [x] `@nestjs/config` com o env validado por um schema Zod 4 no boot
- [x] Env inválido ou incompleto derruba o boot com mensagem que cita a variável
- [x] Namespaces tipados com `registerAs`; nenhum `process.env` fora de `src/config/`
- [x] `.env.example` lista todas as variáveis
- [x] ADR: Zod em toda a validação

### F4 — Pipeline HTTP e erros RFC 9457

- **Depende de:** F1
- **Brief:** §6 Convenções e Erros
- [x] Prefixo `/api/v1` nas rotas de negócio
- [x] Validação com `StandardSchemaValidationPipe` e `@Body/@Query/@Param({ schema })`; entrada inválida responde em RFC 9457 com `errors: [{ path, message }]`
- [x] Filtro global responde `application/problem+json` com `{ type, title, status, detail, instance, requestId }`, preserva `WWW-Authenticate` e `Retry-After` e devolve 500 genérico (com log) para o inesperado
- [x] `DomainError` com `code` e as categorias `NotFoundError` 404, `ConflictError` 409, `ForbiddenError` 403 e `BusinessRuleError` 422; o filtro mapeia por categoria
- [x] `X-Request-Id` válido do cliente é reaproveitado, senão é gerado; volta no header e no corpo de erro
- [x] Catálogo dos `type` (`/problems/<code>`) em `docs/reference/`
- [x] ADR: RFC 9457 com exceções de domínio por categoria

## Onda 3

### D1 — PostgreSQL + Drizzle

- **Depende de:** F3
- **Brief:** §5 Banco; §9 Migrations; §12 Ambiente local
- [x] `docker-compose.yml` sobe `postgres:19`
- [x] `@nestjs/drizzle` com driver `pg` e conexão lida da configuração
- [x] `drizzle-kit generate` grava SQL versionado em `drizzle/`; `npm run db:migrate` aplica
- [x] A app não roda migration no boot
- [x] ADR: PostgreSQL 19 + Drizzle atrás de repositório com token

### M1 — Email

- **Depende de:** F3
- **Brief:** §5 Email; §8 Envio
- [x] `@nestjs/mail` com transporte SMTP configurado pelo env
- [x] Mailpit no `docker-compose`; em dev, os emails aparecem na interface dele
- [x] Transporte em memória nos testes, com acesso aos emails enviados
- [x] Envio com 3 tentativas e backoff
- [x] Templates em pt-BR

### O1 — Logs estruturados

- **Depende de:** F3, F4
- **Brief:** §9 Logs
- [x] `ConsoleLogger` em JSON com `NODE_ENV=production` e legível em dev
- [x] `redact` esconde `password`, `authorization`, `refreshToken` e `token`
- [x] Uma linha por requisição com método, rota, status, duração, `requestId` e, quando autenticada, `userId`
- [x] ADR: `ConsoleLogger` em vez de Pino

### O3 — Segurança HTTP

- **Depende de:** F3
- **Brief:** §9 Segurança HTTP; §13 risco do `helmet` no `NodeAdapter`
- [x] `helmet` funciona com o `NodeAdapter`: headers de segurança presentes nas respostas
- [x] CORS só para as origens de `CORS_ORIGINS`; vazia por padrão (nenhuma origem liberada)
- [x] Body acima de 100 kB é recusado com 413
- [x] `trustProxy` configurável por env

### O4 — OpenAPI

- **Depende de:** F3, F4
- **Brief:** §6 Convenções (OpenAPI)
- [x] `@nestjs/swagger` gera o documento a partir dos schemas Zod
- [x] Swagger UI em `/docs` e JSON em `/docs-json`, fora de `/api/v1`
- [x] `OPENAPI_ENABLED` liga e desliga; padrão `true` fora de produção e `false` em produção
- [x] Respostas de erro documentadas como `application/problem+json`

## Onda 4

### D2 — Pirâmide de testes

- **Depende de:** D1
- **Brief:** §11 Pirâmide de testes
- [x] Um projeto Vitest por camada: `npm test`, `npm run test:int`, `npm run test:e2e`, `npm run test:concurrency`
- [x] Integration e e2e em PGlite 0.6: migrations num banco modelo e um banco por arquivo de teste, cópia do modelo carregada em memória (um cluster PGlite só abre em um processo, então `CREATE DATABASE ... TEMPLATE` obrigaria os arquivos a rodar em série)
- [x] Concorrência sobe um `postgres:19` por execução via Testcontainers (`globalSetup` + `provide/inject`), removido ao fim da execução (sem `withReuse()`)
- [x] `npm run test:cov` gera relatório
- [x] ADR: pirâmide de testes com PGlite e suíte de concorrência em PostgreSQL real

### O2 — Health, readiness e shutdown

- **Depende de:** D1, F4
- **Brief:** §6 Rotas (`/health`, `/ready`); §9 Shutdown e deploy
- [x] `GET /health` (liveness) e `GET /ready` (checa o banco) com `@nestjs/terminus`, fora de `/api/v1`
- [x] `/ready` responde 503 com o banco fora do ar
- [x] `enableShutdownHooks()`; `/health` responde 503 durante o encerramento
- [x] `keepAliveTimeout` configurável por env, com padrão maior que o de load balancers comuns

## Onda 5

### U1 — Domínio de usuários

- **Depende de:** D2, F4
- **Brief:** §7 `users`; §10 Arquitetura
- [x] `users.table.ts` com `id` (`DEFAULT uuidv7()`), `email` único, `passwordHash`, `emailVerified`, `role` (`user` | `admin`, padrão `user`), `createdAt` e `updatedAt` em `timestamptz`, com migration gerada
- [x] Repositório atrás de token, coberto em `test:int`
- [x] Email duplicado vira `ConflictError` de `users.errors.ts`, nunca erro do driver
- [x] `test:concurrency`: dois cadastros simultâneos com o mesmo email criam um único usuário
- [x] `npm run users:promote -- <email>` promove para `admin`; email inexistente sai com código diferente de 0

### C1 — CI e Dependabot

- **Depende de:** F2, D2
- **Brief:** §11 Ferramentas e fluxo
- [x] GitHub Actions em todo PR: lint, `lint:arch` em passo próprio, build e os quatro níveis de teste
- [x] PR com violação de arquitetura ou teste falhando fica reprovado
- [x] Dependabot semanal para npm e GitHub Actions

## Onda 6

### A1 — Cadastro, login e JWT

- **Depende de:** U1
- **Brief:** §6 Rotas `auth`; §8 Tokens e Senha
- [x] `@nestjs/authentication` com guard global e `@Public()` nas rotas públicas
- [x] `POST /auth/register` responde 201; senha de 12 a 128 caracteres, sem regra de mistura, validada só no cadastro
- [x] `POST /auth/login` responde 200 com access token JWT HS256 de 15 min; o boot exige segredo de 32+ bytes
- [x] Login com email inexistente leva o mesmo tempo e devolve o mesmo 401 que senha errada
- [x] Rota autenticada sem token responde 401 em RFC 9457 com `WWW-Authenticate`
- [x] A role vem do usuário carregado do banco a cada requisição, nunca do token
- [x] ADR: `@nestjs/authentication` + `@nestjs/authorization` com JWT bearer e refresh rotativo no banco

### C2 — Imagem Docker

- **Depende de:** C1, O2
- **Brief:** §5 Entrega; §9 Shutdown e deploy e Migrations
- [x] `Dockerfile` multi-stage; a imagem final não tem devDependencies
- [x] O container sobe com `NODE_ENV=production` e env válido e falha no boot com env inválido
- [x] `SIGTERM` encerra limpo: requisições em andamento terminam e o processo sai com 0
- [x] Migrations rodam por comando próprio de release, nunca no boot
- [x] CI roda `docker build`; Dependabot cobre a imagem base

## Onda 7

### A2 — Refresh rotativo e logout

- **Depende de:** A1
- **Brief:** §8 Tokens e Armazenamento
- [x] Store Drizzle registrado com `AuthenticationStorage.registerSource` passa nos testes de contrato do pacote
- [x] `POST /auth/refresh` responde 200 com um par novo; refresh de 30 dias; durações configuráveis por env
- [x] Refresh reutilizado revoga a família inteira, inclusive em chamadas paralelas (`test:concurrency`)
- [x] `POST /auth/logout` responde 204 e revoga o refresh
- [x] Com `NODE_ENV=production`, o boot recusa store em memória

### U2 — Rotas de usuários

- **Depende de:** A1
- **Brief:** §6 Convenções (paginação) e Rotas `users`; §7 `users`
- [x] `GET /users/me` responde 200 com o usuário autenticado, via mapper e sem `passwordHash`
- [x] `@nestjs/authorization` com policy: `GET /users` responde 200 para `admin` e 403 para `user`
- [x] Paginação por cursor: `?limit=&cursor=`, `limit` de 1 a 100 (padrão 20), resposta `{ items, nextCursor }`, sem offset nem `COUNT(*)`
- [x] `limit` fora da faixa responde erro de validação em RFC 9457

### O5 — Rate limit

- **Depende de:** A1
- **Brief:** §9 Rate limit
- [x] `@nestjs/throttler` global, em memória, registrado depois da autenticação
- [x] 100 req/min por usuário autenticado, ou por IP quando anônimo
- [x] `register` e `login` com limite mais apertado
- [x] Limite excedido responde 429 em RFC 9457 com `Retry-After`

## Onda 8

### A3 — Verificação de email

- **Depende de:** A2, M1
- **Brief:** §6 Rotas `auth`; §8 Verificação
- [x] `POST /auth/register` envia o email de verificação
- [x] `POST /auth/email/verify` com `token` válido marca `emailVerified` e responde 200
- [x] Token de uso único e válido por 24 h; reutilizado ou vencido é recusado em RFC 9457
- [x] O link do email não confirma nada por GET
- [x] `POST /auth/email/verification` (autenticada) responde 202 e reenvia o email

### A4 — Reset de senha

- **Depende de:** A2, M1
- **Brief:** §6 Rotas `auth`; §8 Reset
- [x] `POST /auth/password/forgot` responde 202, no mesmo tempo, para qualquer email; só o email cadastrado recebe mensagem
- [x] `POST /auth/password/reset` com token válido troca a senha (12 a 128 caracteres) e responde 200
- [x] Token de uso único e válido por 1 h
- [x] O reset revoga todas as sessões e refresh tokens da conta

## Onda 9

### T1 — Feature `tasks` (referência)

- **Depende de:** U2, A3
- **Brief:** §6 Rotas `tasks`; §7 `tasks`; §10 Arquitetura
- [x] `POST`, `GET`, `GET /:id`, `PATCH /:id` e `DELETE /:id` em `/tasks` com os status da §6
- [x] Usuário sem email verificado recebe 403 `email_unverified`
- [x] Task de outro usuário (inclusive para `admin`) e ID mal formado respondem 404
- [x] `GET /tasks` filtra por `?status=` e pagina por cursor
- [x] Schema Zod: `title` de 1 a 200, `description` até 2000, `status` enum, `dueAt` ISO 8601; `PATCH` parcial rejeita `null`
- [x] Padrões completos: controller → service → repositório por token, `tasks.errors.ts`, mapper de resposta, 409 por violação de unicidade
- [x] Testes em unit (policy, mapper, service), integration (repositório) e e2e (contrato HTTP)

## Onda 10

### R1 — Template pronto (v0.1.0)

- **Depende de:** T1, A4, O1, O3, O4, O5, C2
- **Brief:** §14 Decisões que viram ADR; §15 Critérios de pronto
- [x] Todos os critérios de pronto da §15 conferidos
- [x] How-to "criar uma feature copiando `tasks/`" seguido do zero numa feature descartável, sem nenhuma decisão nova
- [x] `AppController` e `AppService` de exemplo removidos e `AGENTS.md` atualizado
- [x] README com início rápido: clonar, `docker compose up`, `npm run db:migrate`, `npm run start:dev`
- [x] Os 8 ADRs da §14 com status `accepted` em `docs/adr/`
- [x] `## Não lançado` do CHANGELOG vira `## 0.1.0 — <data>`
