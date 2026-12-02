# Testes

Referência das camadas de teste, dos comandos, dos bancos que cada camada usa e das funções de apoio.

## Camadas

O Vitest roda um projeto por camada. O sufixo do arquivo define a camada.

| Camada | Comando | Arquivos | Banco | Precisa de Docker |
|---|---|---|---|---|
| Unitária | `npm test` | `src/**/*.spec.ts` | nenhum | não |
| Integração | `npm run test:int` | `*.int-spec.ts`, em `src/` ou `test/` | PGlite | não |
| E2E | `npm run test:e2e` | `test/**/*.e2e-spec.ts` | PGlite | não |
| Concorrência | `npm run test:concurrency` | `*.concurrency-spec.ts`, em `src/` ou `test/` | PostgreSQL 19 em container | sim |

| Camada | O que cobre |
|---|---|
| Unitária | Policies, mappers e regras de um service com o repositório mockado. |
| Integração | Repositórios e stores com SQL real; services com as policies reais. |
| E2E | O contrato HTTP: status, corpo e headers de cada rota, com a aplicação inteira. |
| Concorrência | Corridas, locks e transações que se cruzam. |

Um teste de integração ou de concorrência fica ao lado do código que exercita: `users.repository.int-spec.ts` ao lado de `users.repository.ts`.

## Outros comandos

| Comando | O que faz |
|---|---|
| `npm run test:watch` | Roda os testes unitários e os repete a cada mudança. |
| `npm run test:cov` | Roda as camadas unitária, de integração e e2e e grava o relatório de cobertura em `coverage/`. Não há meta mínima. |
| `npm run test:debug` | Roda os testes unitários à espera de um depurador. |
| `npx vitest run --project <camada> <arquivo>` | Roda um arquivo. As camadas são `unit`, `int`, `e2e` e `concurrency`. |

## Ambiente

O campo `env` de `vitest.config.ts` fixa as variáveis de ambiente de todos os projetos; veja [Configuração](configuracao.md#nos-testes). A `DATABASE_URL` fixada não aponta para banco nenhum: os testes recebem o banco pelas funções abaixo.

## Banco dos testes de integração e e2e

O banco é o PGlite: o PostgreSQL 19 rodando dentro do processo de teste, sem servidor.

| Comportamento | Detalhe |
|---|---|
| Banco modelo | No início da execução de cada projeto, um banco é criado, recebe as migrations de `drizzle/` e é gravado num arquivo temporário, apagado ao fim. |
| Um banco por arquivo de teste | Cada arquivo carrega a sua cópia do modelo. Um arquivo nunca vê as linhas de outro. |
| Dentro de um arquivo | Toda chamada de `createTestDatabase` devolve o mesmo banco, sobre o mesmo pool: os testes e as aplicações que o arquivo cria o compartilham. |
| Conexão única | O pool tem uma conexão. Uma query feita fora de uma transação aberta espera por ela e falha depois de 5 segundos. |
| Concorrência | Não há: duas queries nunca rodam ao mesmo tempo. Corridas são testadas na camada de concorrência. |
| Driver | O mesmo `pg` da aplicação, sobre o PGlite: `createPglitePool` adapta os dois, para as queries do Drizzle e as falhas de query se comportarem como no PostgreSQL real. |

```ts
function createTestDatabase(): Promise<Database>
```

`createTestDatabase`, de `test/database/test-database.ts`, devolve o banco do arquivo de teste, com o tipo que a aplicação injeta. Não encerre o pool: ele é do arquivo inteiro e some com ele.

`createTestApp` já entrega esse banco à aplicação, e `app.close()` não o encerra; veja [Inicialização da aplicação](inicializacao.md#aplicação-nos-testes-e2e).

## Banco dos testes de concorrência

O banco é um PostgreSQL 19 real, num container criado pelo Testcontainers.

| Comportamento | Detalhe |
|---|---|
| Container | Imagem `postgres:19`. Cada execução cria o seu container e o remove ao fim; se o processo morrer antes, o próprio Testcontainers o remove. |
| Banco modelo | No início da execução, o banco `model` é criado e recebe as migrations. |
| Um banco por chamada | Cada chamada de `createPostgresDatabase` cria um banco `test_<id>` com `CREATE DATABASE ... TEMPLATE model`. |
| Execuções simultâneas | Cada execução tem o seu container, então duas não interferem uma na outra. |
| Pool | Até 10 conexões: as queries rodam de fato ao mesmo tempo. |

```ts
function createPostgresDatabase(): Promise<Database>
```

`createPostgresDatabase`, de `test/database/postgres-database.ts`, devolve um banco novo. Encerre o pool ao fim da suíte com `db.$client.end()`.

## Prazo da preparação

A criação do banco modelo tem prazo: 60 segundos no PGlite e 5 minutos no container, que na primeira execução também baixa a imagem. Passado o prazo, a execução falha com `did not finish in <n> s`. Sem o prazo, uma preparação travada encerraria a execução com código 0 e nenhum teste rodado.

## Arquivos

| Arquivo | Papel |
|---|---|
| `vitest.config.ts` | Os quatro projetos, o ambiente e a cobertura. |
| `test/create-test-app.ts` | `createTestApp`, `mailbox` e `PROBLEM_JSON` (o `Content-Type` das respostas de erro). |
| `test/database/test-database.ts` | `createTestDatabase`. |
| `test/database/postgres-database.ts` | `createPostgresDatabase`. |
| `test/database/pglite-model.global-setup.ts` | Cria o banco modelo do PGlite. |
| `test/database/pglite-pool.ts` | `createPglitePool`: o pool do `pg` sobre uma instância do PGlite. |
| `test/database/postgres-container.global-setup.ts` | Sobe o container e cria o banco modelo. |
| `src/database/migrations.ts` | `applyMigrations`: aplica as migrations de `drizzle/` ao banco modelo, com o mesmo código do passo de release. |
| `test/image/smoke.sh` | Teste de fumaça da imagem de produção, fora do Vitest. Veja [Imagem de produção](imagem-docker.md#teste-de-fumaça). |
| `test/database/deadline.ts` | `withDeadline`: o prazo da preparação. |

Para escrever um teste que usa o banco, veja [Testar código que usa o banco](../how-to/testar-codigo-que-usa-o-banco.md). O motivo de usar PGlite e de reservar o PostgreSQL real para a concorrência está no [ADR 0008](../adr/0008-testar-com-pglite-e-reservar-postgresql-real-para-concorrencia.md).
