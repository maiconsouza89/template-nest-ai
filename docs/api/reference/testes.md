# Testes

Referência das camadas de teste, dos comandos, dos bancos e do bucket que cada camada usa e das funções de apoio.

## Camadas

O Vitest roda um projeto por camada. O sufixo do arquivo define a camada.

| Camada | Comando | Arquivos | Banco | Bucket das imagens | Precisa de Docker |
|---|---|---|---|---|---|
| Unitária | `pnpm test` | `apps/api/src/**/*.spec.ts` | nenhum | `InMemoryDisk` do `@nestjs/storage`, criado pelo teste | não |
| Integração | `pnpm test:int` | `apps/api/src/**/*.int-spec.ts` | PostgreSQL 19 em container | nenhum | sim |
| E2E | `pnpm test:e2e` | `apps/api/test/**/*.e2e-spec.ts` | PostgreSQL 19 em container | RustFS em container | sim |

Um teste unitário ou de integração fica ao lado do código que exercita: `users.repository.int-spec.ts` ao lado de `users.repository.ts`.

## O que testar em cada camada

Cada regra é testada uma vez, na camada mais barata que a prova. O raciocínio está em [Estratégia de testes](../explanation/estrategia-de-testes.md).

| Camada | O que cobre | O que não cobre |
|---|---|---|
| Unitária | A regra de um service com o repositório trocado por `useValue`, uma policy com regra, uma função com lógica (`toPage`, `isUniqueViolation`, `isForeignKeyViolation`, `containsPattern`, o cursor de `tasks.cursor.ts`) e o `envSchema`. | A ligação de um módulo do Nest (que um provider existe, que um `forRoot` recebeu as opções), um mapper ou um schema que o e2e já exercita. |
| Integração | Um caso por comportamento de cada método de um repositório ou store, com SQL real: o filtro por dono, a paginação, a constraint que vira erro de domínio, a escrita numa linha que não existe. As corridas que provam uma regra, com chamadas simultâneas. A suíte de contrato do `@nestjs/authentication` nos stores e o job de limpeza. | O que o banco já garante sozinho e nenhum método promete, como um `check` da tabela. |
| E2E | O que o cliente vê: de cada rota, o caminho feliz e o erro principal, com status, corpo e headers, mais o que só aparece por HTTP (401, 403). | Detalhe interno, como qual método do repositório foi chamado, e as variações de uma regra já provada numa camada abaixo. |

Os arquivos e2e são um por feature (`auth`, `users`, `tasks`), mais `health`, `http-pipeline` e `openapi`. O `apps/api/test/openapi.e2e-spec.ts` confere, só com o `AppModule`, que o documento pede o token exatamente nas rotas que o guard recusa sem ele (401 `missing_credentials`). O `apps/api/test/http-pipeline.e2e-spec.ts` cobre o que vale para toda rota, com um controller de teste: o prefixo, o request ID, o formato do problema, a validação de body, query e `:id`, a rota inexistente, os logs (linha por requisição, request ID em toda linha e mascaramento dos headers), os headers de segurança, o CORS, o limite de requisições e o documento OpenAPI.

`tasks` é o exemplo das três camadas, e os testes de `users` e `auth` têm a mesma organização:

| Arquivo | Camada | Casos |
|---|---|---|
| `apps/api/src/tasks/tasks.service.spec.ts` | Unitária | Quem não é membro da organização é recusado antes de qualquer acesso às tarefas; buscar, alterar e apagar uma tarefa que a organização não tem rejeitam com `TaskNotFoundError`; o responsável é repassado ao repositório. |
| `apps/api/src/tasks/tasks.cursor.spec.ts` | Unitária | O cursor da lista vai e volta em cada ordenação, com o prazo ausente e com um prazo depois do ano 9999; um texto que nenhuma página devolveu não é um cursor. |
| `apps/api/src/tasks/tasks.repository.int-spec.ts` | Integração | Os padrões do banco, duas criações simultâneas do mesmo título, a tarefa de outra organização invisível, as chaves estrangeiras de `organization_id`, `created_by` e do responsável (com a participação que acaba enquanto a tarefa é atribuída), a caminhada das páginas nas três ordenações, o filtro por status, a busca e a contagem. |
| `apps/api/test/tasks.e2e-spec.ts` | E2E | 201, 409 e 400 no `POST`; a lista paginada, a busca, a caminhada por prazo e o 400 do cursor de outra ordenação; a contagem; 200, 404 e 400 no `GET /:id`; 200, 404 e 400 no `PATCH`; 204 e 404 no `DELETE`; 401, 403 e o 404 `organization_not_found` a quem não é membro; o responsável (201 com `author` e `assignee`, 422 `assignee_not_member`, `assigneeId: null`); as tarefas que ficam, sem responsável, quando um membro sai ou é removido. |

Antes de apagar um teste, veja que regra ele prova. Se a regra fica e nenhum outro teste a prova, o teste fica, ou muda para a camada mais barata.

## Outros comandos

| Comando | O que faz |
|---|---|
| `pnpm --filter api test:watch` | Roda os testes unitários e os repete a cada mudança. |
| `pnpm --filter api test:cov` | Roda as camadas unitária, de integração e e2e e grava o relatório de cobertura em `apps/api/coverage/`. Não há meta mínima. |
| `pnpm --filter api test:debug` | Roda os testes unitários à espera de um depurador. |
| `pnpm --filter api exec vitest run --project <camada> <arquivo>` | Roda um arquivo. As camadas são `unit`, `int` e `e2e`. |

## Ambiente

O campo `env` de `apps/api/vitest.config.ts` fixa as variáveis de ambiente de todos os projetos; veja [Configuração](configuracao.md#nos-testes). A `DATABASE_URL` fixada não aponta para banco nenhum: os testes recebem o banco pelas funções abaixo, e a aplicação do e2e, pelo `createTestApp`.

## Banco dos testes de integração e e2e

O banco é o PostgreSQL 19 de produção, num container criado pelo Testcontainers.

| Comportamento | Detalhe |
|---|---|
| Container | Imagem `postgres:19`. Cada projeto (`int`, `e2e`) sobe o seu container no início da execução e o remove ao fim; se o processo morrer antes, o próprio Testcontainers o remove. A primeira execução numa máquina também baixa a imagem. |
| Banco modelo | Logo depois de subir o container, o banco `model` é criado e recebe as migrations de `apps/api/drizzle/`. |
| Um banco por arquivo de teste | Na primeira chamada de um arquivo, `testDatabaseUrl` cria um banco `test_<id>` com `CREATE DATABASE ... TEMPLATE model`. Um arquivo nunca vê as linhas de outro. O banco some com o container. |
| Dentro de um arquivo | Os testes e as aplicações que o arquivo cria usam o mesmo banco. Cada `createTestDatabaseModule` e cada aplicação abre o seu pool. |
| Pool | Até 10 conexões (padrão do driver): as queries rodam de fato ao mesmo tempo, e as corridas aparecem nos testes de integração. |

```ts
function testDatabaseUrl(): Promise<string>
function useTestDatabase(builder: TestingModuleBuilder): TestingModuleBuilder
function createTestDatabaseModule(metadata: { imports?; providers? }): Promise<TestingModule>
function testDatabase(app: INestApplicationContext): Database
```

Todas vêm de `apps/api/test/database/postgres-database.ts`.

- `testDatabaseUrl` devolve a URL do banco do arquivo de teste.
- `useTestDatabase` sobrescreve o namespace `databaseConfig.KEY` com `{ url }` num módulo de teste, e o `DatabaseModule` conecta nesse banco. `createTestApp` e `createTestDatabaseModule` a usam. `app.close()` encerra o pool da aplicação; veja [Pipeline HTTP](pipeline-http.md#nos-testes).
- `createTestDatabaseModule` monta, para um teste de integração, o `DatabaseModule` da aplicação com os `providers` (repositórios, stores, um job) e os módulos de feature de `imports`: eles recebem o `TransactionHost` de produção. Pegue cada um com `module.get()` e encerre o pool no `afterAll` com `module.close()`.
- `testDatabase` devolve o client de um módulo ou de uma aplicação de teste, para preparar e conferir as tabelas.

`authenticationStorageProvider()`, de `apps/api/test/authentication-storage.ts`, é o provider do `AuthenticationStorage` para um teste que monta um store sem o `AuthenticationModule`.

`@Transactional()` usa o `TransactionHost` da última aplicação ou módulo criado no processo. Num arquivo de teste, mantenha uma aplicação viva por vez quando o código exercitado abre transação: com duas, a transação de uma roda no pool da mais nova.

## Bucket dos testes e2e

O projeto `e2e` sobe também um RustFS, o mesmo servidor S3 do `docker-compose.yml`, num container do Testcontainers, pelo global setup `apps/api/test/storage/rustfs-container.global-setup.ts`.

| Comportamento | Detalhe |
|---|---|
| Container | Imagem `rustfs/rustfs:1.0.7`, a mesma versão do `docker-compose.yml`, do teste de fumaça e das jornadas: mude as quatro juntas. Sobe uma vez por execução, com o console desligado, e espera `/health/ready` por até 30 segundos. Se o container não responder, o global setup tenta de novo, até 3 vezes, com um aviso na saída: de vez em quando, com a máquina ocupada, um container não responde na porta mapeada, por causa ainda desconhecida. |
| Bucket | `test-images`, criado com o `rc` da própria imagem e com a mesma política do bucket do `docker-compose.yml`: qualquer um lê um objeto, ninguém lista nem grava sem as credenciais. |
| Credenciais | `rustfs-test` e `rustfs-test-secret`, de `apps/api/test/storage/test-storage.ts`. |
| Na aplicação | `createTestApp` sobrescreve o namespace `storageConfig.KEY` com `testStorageConfig()`, que lê o endereço do container (`inject('s3Endpoint')`). A opção `storage` troca campos dele, como um `endpoint` onde nada escuta, para o bucket fora do ar. |
| Entre os testes | O bucket é um só para a execução: um teste não conta os arquivos do bucket inteiro, e sim confere as chaves que ele mesmo gravou. |

As camadas unitária e de integração não alcançam o bucket. O unitário de `ImageStorageService` e dos services que o usam monta o serviço sobre um `InMemoryDisk`, como recomenda a documentação do `@nestjs/storage`; os repositórios, na integração, só gravam a chave.

Para simular uma falha do bucket sem parar o container, o teste espiona o disco da aplicação e rejeita com `bucketDown(operação)`, de `apps/api/test/storage/bucket-down.ts`, o `StorageServiceError` que o `@nestjs/storage` lança. As imagens de teste saem de `apps/api/test/storage/images.ts`: `solid` e `halves` criam imagens com o `sharp`, `colorAt` lê a cor de um pixel, `uploadPhoto` e `uploadLogo` chamam as rotas, e `download` baixa um arquivo pela URL pública, sem sessão.

## Funções de apoio dos testes e2e

```ts
function createTestApp(metadata: ModuleMetadata, options?: { http?: Partial<HttpConfig>; rateLimit?: boolean; storage?: Partial<StorageConfig> }): Promise<NestNodeApplication>
function signIn(app, email: string, options?: { verified?: boolean; name?: string }): Promise<TokenPair>
function cookieOf(res): string
function mailbox(app): InMemoryMailTransport
```

- `createTestApp` cria a aplicação como o `main.ts`; veja [Pipeline HTTP](pipeline-http.md#nos-testes).
- `signIn` cria uma conta e abre uma sessão dela com `SessionService.create`, sem passar pelo cadastro nem pelo login, e devolve `{ cookie, userId }`; o teste manda `.set('Cookie', cookie)`. `sessionCookie(app, userId)` abre uma sessão de uma conta que já existe. O email fica verificado, salvo com `{ verified: false }`, e a conta fica sem nome, como uma de antes de o nome existir, salvo com `{ name }`. `cookieOf(res)` devolve o cookie da sessão que uma resposta define, sem os atributos, como o web o guarda: é como um teste segue com a sessão depois de um login real ou de uma troca de senha. Só `apps/api/test/auth.e2e-spec.ts` entra pelo login real.
- `mailbox` devolve a [caixa de teste](email.md#nos-testes).

## Arquivos

| Arquivo | Papel |
|---|---|
| `apps/api/vitest.config.ts` | Os três projetos, o ambiente e a cobertura. |
| `apps/api/test/create-test-app.ts` | `createTestApp`, `signIn`, `cookieOf`, `mailbox` e `PROBLEM_JSON` (o `Content-Type` das respostas de erro). |
| `apps/api/test/database/postgres-database.ts` | `testDatabaseUrl`, `useTestDatabase`, `createTestDatabaseModule` e `testDatabase`. |
| `apps/api/test/authentication-storage.ts` | `authenticationStorageProvider`. |
| `apps/api/test/database/postgres-container.global-setup.ts` | Sobe o container e cria o banco modelo. |
| `apps/api/test/storage/rustfs-container.global-setup.ts` | Sobe o RustFS do projeto `e2e` e cria o bucket público. |
| `apps/api/test/storage/test-storage.ts` | `testStorageConfig`, o namespace `storage` apontado para o container, e as credenciais dele. |
| `apps/api/test/storage/images.ts` | As imagens de teste e as chamadas das rotas de envio. |
| `apps/api/test/storage/bucket-down.ts` | `bucketDown`, o erro de um bucket que não responde. |
| `apps/api/src/database/migrations.ts` | `applyMigrations`: aplica as migrations de `apps/api/drizzle/` ao banco modelo, com o mesmo código do passo de release. |
| `apps/api/test/image/smoke.sh` | Teste de fumaça da imagem de produção, fora do Vitest. Veja [Teste de fumaça](../../reference/entrega.md#teste-de-fumaça). |

Para escrever um teste que usa o banco, veja [Testar código que usa o banco](../how-to/testar-codigo-que-usa-o-banco.md). O motivo de testar com PostgreSQL real está no [ADR 0010](../../adr/0010-testar-com-postgresql-real-em-container.md).
