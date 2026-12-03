# Testes

Referência das camadas de teste, dos comandos, dos bancos que cada camada usa e das funções de apoio.

## Camadas

O Vitest roda um projeto por camada. O sufixo do arquivo define a camada.

| Camada | Comando | Arquivos | Banco | Precisa de Docker |
|---|---|---|---|---|
| Unitária | `npm test` | `src/**/*.spec.ts` | nenhum | não |
| Integração | `npm run test:int` | `src/**/*.int-spec.ts` | PostgreSQL 19 em container | sim |
| E2E | `npm run test:e2e` | `test/**/*.e2e-spec.ts` | PostgreSQL 19 em container | sim |

| Camada | O que cobre |
|---|---|
| Unitária | Policies, mappers e regras de um service com o repositório mockado. |
| Integração | Repositórios e stores com SQL real, inclusive corridas, locks e transações que se cruzam. |
| E2E | O contrato HTTP: status, corpo e headers de cada rota, com a aplicação inteira. |

Um teste de integração fica ao lado do código que exercita: `users.repository.int-spec.ts` ao lado de `users.repository.ts`.

## Outros comandos

| Comando | O que faz |
|---|---|
| `npm run test:watch` | Roda os testes unitários e os repete a cada mudança. |
| `npm run test:cov` | Roda as camadas unitária, de integração e e2e e grava o relatório de cobertura em `coverage/`. Não há meta mínima. |
| `npm run test:debug` | Roda os testes unitários à espera de um depurador. |
| `npx vitest run --project <camada> <arquivo>` | Roda um arquivo. As camadas são `unit`, `int` e `e2e`. |

## Ambiente

O campo `env` de `vitest.config.ts` fixa as variáveis de ambiente de todos os projetos; veja [Configuração](configuracao.md#nos-testes). A `DATABASE_URL` fixada não aponta para banco nenhum: os testes recebem o banco pelas funções abaixo, e a aplicação do e2e, pelo `createTestApp`.

## Banco dos testes de integração e e2e

O banco é o PostgreSQL 19 de produção, num container criado pelo Testcontainers.

| Comportamento | Detalhe |
|---|---|
| Container | Imagem `postgres:19`. Cada projeto (`int`, `e2e`) sobe o seu container no início da execução e o remove ao fim; se o processo morrer antes, o próprio Testcontainers o remove. A primeira execução numa máquina também baixa a imagem. |
| Banco modelo | Logo depois de subir o container, o banco `model` é criado e recebe as migrations de `drizzle/`. |
| Um banco por arquivo de teste | Na primeira chamada de um arquivo, `testDatabaseUrl` cria um banco `test_<id>` com `CREATE DATABASE ... TEMPLATE model`. Um arquivo nunca vê as linhas de outro. O banco some com o container. |
| Dentro de um arquivo | Os testes e as aplicações que o arquivo cria usam o mesmo banco. Cada `createTestDatabase` e cada aplicação abre o seu pool. |
| Pool | Até 10 conexões, com as opções de conexão da aplicação (`connectionOptions`): as queries rodam de fato ao mesmo tempo, e as corridas aparecem nos testes de integração. |

```ts
function testDatabaseUrl(): Promise<string>
function createTestDatabase(): Promise<Database>
```

Ambas vêm de `test/database/postgres-database.ts`.

- `testDatabaseUrl` devolve a URL do banco do arquivo de teste. `createTestApp` a usa: ele sobrescreve o namespace `databaseConfig.KEY` com `{ url }`, e o `DatabaseModule` conecta nesse banco. `app.close()` encerra o pool da aplicação; veja [Inicialização da aplicação](inicializacao.md#aplicação-nos-testes-e2e).
- `createTestDatabase` devolve o banco do arquivo sobre um pool novo, com o tipo que a aplicação injeta. Encerre o pool no `afterAll` com `db.$client.end()`.

## Arquivos

| Arquivo | Papel |
|---|---|
| `vitest.config.ts` | Os três projetos, o ambiente e a cobertura. |
| `test/create-test-app.ts` | `createTestApp`, `mailbox` e `PROBLEM_JSON` (o `Content-Type` das respostas de erro). |
| `test/database/postgres-database.ts` | `testDatabaseUrl` e `createTestDatabase`. |
| `test/database/postgres-container.global-setup.ts` | Sobe o container e cria o banco modelo. |
| `src/database/migrations.ts` | `applyMigrations`: aplica as migrations de `drizzle/` ao banco modelo, com o mesmo código do passo de release. |
| `test/image/smoke.sh` | Teste de fumaça da imagem de produção, fora do Vitest. Veja [Imagem de produção](imagem-docker.md#teste-de-fumaça). |

Para escrever um teste que usa o banco, veja [Testar código que usa o banco](../how-to/testar-codigo-que-usa-o-banco.md). O motivo de testar com PostgreSQL real está no [ADR 0010](../adr/0010-testar-com-postgresql-real-em-container.md).
