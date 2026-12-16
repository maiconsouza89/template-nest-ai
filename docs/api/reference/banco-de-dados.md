# Banco de dados

Referência do banco PostgreSQL: o serviço local, a conexão que a aplicação registra, as transações, a paginação das listas, os comandos de migration e os arquivos envolvidos.

## Versões

| Item | Versão | Observação |
|---|---|---|
| PostgreSQL | 19 | Imagem `postgres:19` no `docker-compose.yml`. |
| `drizzle-orm` | 1.0.0-rc.6 | Versão exata no `apps/api/package.json` (release candidate). |
| `drizzle-kit` | 1.0.0-rc.6 | Versão exata; dependência de desenvolvimento. |
| `@nestjs/drizzle` | 0.0.2 | Versão exata. |
| `pg` | 8 | Driver. |
| `nestjs-cls` | 7 | Guarda a transação em `AsyncLocalStorage`. De terceiros. |
| `@nestjs-cls/transactional` | 4 | `@Transactional()` e `TransactionHost`. |
| `@nestjs-cls/transactional-adapter-drizzle-orm` | 2 | Adapter do plugin para o Drizzle. |

## Serviço local

`docker compose up -d --wait` sobe o serviço `postgres` e só retorna quando ele aceita conexões.

| Parâmetro | Valor |
|---|---|
| Usuário, senha e banco | `app`, `app` e `app` |
| Endereço no host | `127.0.0.1:5432` |
| Porta no host | `5432`, ou o valor de `POSTGRES_PORT` |
| Dados | volume `postgres-data` |
| URL correspondente | `postgres://app:app@localhost:5432/app` (a do `apps/api/.env.example`) |

`POSTGRES_PORT` é lida só pelo Docker Compose, do shell ou de um `.env` na raiz do repositório, opcional e só para as portas. Ao mudá-la, use a mesma porta em `DATABASE_URL`.

`docker compose down` para o serviço e mantém os dados. `docker compose down -v` apaga também o volume.

## Conexão

`DatabaseModule`, em `apps/api/src/database/database.module.ts`, registra o banco com o `DrizzleModule` do `@nestjs/drizzle` e o driver `pg`. O `AppModule` o importa.

| Comportamento | Detalhe |
|---|---|
| Origem da URL | Campo `url` do namespace `database` (variável `DATABASE_URL`). Veja [Configuração](configuracao.md). |
| Pool | Um pool do `pg` por aplicação, com no máximo 10 conexões (padrão do driver). |
| Primeira conexão | Na primeira query. Subir a aplicação não abre conexão: ela sobe mesmo com o banco fora do ar. |
| Espera por conexão | 5 segundos. Passado o prazo, a query falha, com o banco inacessível ou com todas as conexões do pool ocupadas. |
| Fechamento | O pool é fechado em `app.close()`. |
| Migrations | A aplicação nunca aplica migrations ao subir. |

## Injeção

Repositórios (`*.repository.ts`) e stores (`*.store.ts`) injetam o `TransactionHost` e rodam toda query por `txHost.tx`:

```ts
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { eq } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import { examples } from './examples.table.js';

@Injectable()
export class ExampleRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  async findById(id: string) {
    const [row] = await this.txHost.tx
      .select()
      .from(examples)
      .where(eq(examples.id, id));
    return row;
  }
}
```

| Nome | Arquivo | Papel |
|---|---|---|
| `TransactionHost` | `@nestjs-cls/transactional` | Classe injetada pelo tipo: importe o valor, não `import type`. |
| `DatabaseAdapter` | `apps/api/src/database/database.ts` | Argumento de tipo do `TransactionHost`: dá a `txHost.tx` a API de queries do Drizzle. |
| `txHost.tx` | | A transação aberta por `@Transactional()`; fora de uma, o client, e cada query é confirmada sozinha. Leia a cada query: não guarde o valor num campo. |
| `Database` | `apps/api/src/database/database.ts` | O client: o Drizzle sobre um pool do `pg`, acessível em `db.$client`. |

O client é injetado com `@InjectDrizzle()` só em `apps/api/src/database/`. Quem o usa é a `DatabaseProbe`: a verificação de prontidão testa a conexão e nunca participa de uma transação. Um repositório que guardasse o client rodaria fora da transação de quem o chama.

Os dois providers são globais: nenhum módulo precisa importar o `DatabaseModule` para injetá-los. As [regras de arquitetura](arquitetura.md) reprovam `@nestjs/drizzle` fora de `apps/api/src/database/`, e `drizzle-orm`, `pg`, `DatabaseAdapter` e `TransactionHost` em controllers e services.

## Transações

O `DatabaseModule` registra o `ClsModule` do `nestjs-cls` com o plugin transacional e o adapter do Drizzle, sobre o token do client. Um método marcado com `@Transactional()` abre uma transação e a guarda num `AsyncLocalStorage`; todo repositório e store chamado dentro dele, de qualquer feature, a encontra em `txHost.tx`.

| Situação | O que acontece |
|---|---|
| O método retorna | `COMMIT`: todas as escritas valem. |
| O método lança | `ROLLBACK`: nenhuma escrita vale, e o erro segue para quem chamou. |
| `@Transactional()` dentro de outro | Entra na transação que já está aberta. |
| Fora de `@Transactional()` | Cada query é confirmada sozinha, numa conexão do pool: numa requisição, no comando `users:promote` e no job de limpeza. |

Quem usa `@Transactional()` hoje: `OrganizationsService.createWithOwner` (o cadastro) e `create` (a [criação de uma organização](organizacoes.md#criar-uma-organização)), as mudanças de membros de uma organização e os convites (gravar, cancelar e aceitar); veja [Organizações](organizacoes.md#o-último-owner) e [Convites](organizacoes.md#convites). O `ClsModule` não monta middleware: o contexto só existe dentro de um método transacional.

Dentro de um método transacional:

- Todas as queries usam a mesma conexão, uma depois da outra. Não dispare duas com `Promise.all`.
- Nada de chamada HTTP, envio de email ou fila: a conexão e os locks ficam presos enquanto o serviço externo não responde.
- Um erro do banco encerra a transação. Depois de uma query que falhou (inclusive uma violação de unicidade convertida em erro de domínio, como `EmailAlreadyRegisteredError`), o PostgreSQL recusa as seguintes e desfaz tudo no fim, mesmo que o método capture o erro e retorne. Deixe o erro subir.
- As operações do `@nestjs/authentication` (abrir e terminar uma sessão, a redefinição de senha e a verificação de email) ficam de fora: os stores entram na transação, e a sessão apagada ou o token gasto antes de um erro seriam desfeitos com ela.

Para usar, veja [Gravar por duas features numa transação](../how-to/gravar-por-duas-features-numa-transacao.md). O motivo da escolha está no [ADR 0014](../../adr/0014-propagar-transacoes-com-nestjs-cls.md).

## Tabelas

Cada feature declara as suas tabelas em `apps/api/src/<feature>/<feature>.table.ts`. O Drizzle Kit lê todos os arquivos `apps/api/src/**/*.table.ts`.

| Tabela | Arquivo | Documento |
|---|---|---|
| `users` | `apps/api/src/users/users.table.ts` | [Usuários](usuarios.md) |
| `sessions` | `apps/api/src/auth/sessions.table.ts` | [Autenticação](autenticacao.md#tabela-sessions) |
| `email_tokens` | `apps/api/src/auth/email-tokens.table.ts` | [Autenticação](autenticacao.md#tabela-email_tokens) |
| `tasks` | `apps/api/src/tasks/tasks.table.ts` | [Tarefas](tarefas.md#tabela-tasks) |
| `organizations`, `organization_members`, `organization_invitations` | `apps/api/src/organizations/organizations.table.ts` | [Organizações](organizacoes.md#tabelas) |

## Violação de unicidade

```ts
function isUniqueViolation(error: unknown, constraint: string): boolean
```

`isUniqueViolation`, de `apps/api/src/database/unique-violation.ts`, diz se uma query falhou na constraint única `constraint` (erro `23505` do PostgreSQL). Procura em toda a cadeia de `cause`, porque o Drizzle embrulha o erro do driver; a procura é a de `isConstraintViolation(error, code, constraint)`, de `apps/api/src/database/constraint-violation.ts`, que a [violação de chave estrangeira](#violação-de-chave-estrangeira) também usa.

O repositório grava e converte a violação num erro de domínio que estende `ConflictException`, em vez de consultar antes se o valor existe: duas requisições simultâneas passariam as duas pela consulta.

```ts
try {
  const [created] = await this.txHost.tx
    .insert(users)
    .values({ email: user.email, passwordHash: user.passwordHash })
    .returning();
  return created;
} catch (error) {
  if (isUniqueViolation(error, USERS_EMAIL_UNIQUE)) {
    throw new EmailAlreadyRegisteredError({ cause: error });
  }
  throw error;
}
```

Dê nome à constraint na tabela (`text().unique('users_email_unique')`) e compare com esse nome: uma tabela com mais de uma constraint única precisa saber qual falhou.

## Violação de chave estrangeira

```ts
function isForeignKeyViolation(error: unknown, constraint: string): boolean
```

`isForeignKeyViolation`, de `apps/api/src/database/foreign-key-violation.ts`, diz se uma query falhou na chave estrangeira `constraint` (erro `23503` do PostgreSQL): a linha para a qual ela aponta não existe. Como `isUniqueViolation`, procura em toda a cadeia de `cause`.

Serve quando a regra de negócio cabe numa chave estrangeira. O repositório grava e converte a violação num erro de domínio, em vez de consultar antes se a linha existe: ela pode sumir entre a consulta e a gravação. O exemplo é o [responsável](tarefas.md#responsável) de uma tarefa, que precisa ser membro da organização dela:

```ts
try {
  return await write();
} catch (error) {
  if (isUniqueViolation(error, TASKS_ORGANIZATION_TITLE_UNIQUE)) {
    throw new TaskTitleTakenError(error);
  }
  if (isForeignKeyViolation(error, TASKS_ASSIGNEE_MEMBERSHIP_FKEY)) {
    throw new AssigneeNotMemberError(error);
  }
  throw error;
}
```

Dê nome à chave na tabela (`foreignKey({ name: 'tasks_assignee_membership_fkey', ... })`) e exporte o nome numa constante do `*.table.ts`: o repositório compara com ela.

## Busca em texto

```ts
function containsPattern(text: string): string
```

`containsPattern`, de `apps/api/src/database/like.ts`, monta o padrão de `LIKE` ou `ILIKE` que acha `text` em qualquer posição de um valor: `%text%`, com `%`, `_` e `\` do texto escapados, para valerem por si mesmos e não como curingas. Um repositório que busca pelo que o cliente digitou usa a função, como a [busca de tarefas](tarefas.md#busca): `ilike(tasks.title, containsPattern(q))`.

## Paginação

Toda lista da API pagina por cursor, com o mesmo contrato.

### Contrato

```http
GET /api/v1/users?limit=2&cursor=0198c0de-0000-7000-8000-000000000002
```

| Parâmetro | Regra | Padrão |
|---|---|---|
| `limit` | Inteiro de 1 a 100: o máximo de itens da página. | 20 |
| `cursor` | O `nextCursor` da página anterior. Sem ele, a resposta é a primeira página. | ausente |

```json
{
  "items": [{ "id": "0198c0de-0000-7000-8000-000000000003" }],
  "nextCursor": null
}
```

| Campo | Conteúdo |
|---|---|
| `items` | Os itens da página, em ordem de criação, do mais antigo para o mais novo, salvo na [lista de tarefas](#lista-com-outra-ordenação), que tem ordenação própria, e na de membros de uma organização, que segue a entrada na organização. Vazio quando não há mais nada. |
| `nextCursor` | O valor a mandar em `cursor` para ler a página seguinte, ou `null` na última página. |

- Para ler a lista inteira, o cliente repete a chamada com o `nextCursor` recebido até vir `null`.
- O cursor é o `id` do último item da página, salvo na lista de tarefas, em que é um texto que leva a ordenação, e na de membros de uma organização, em que é um texto com a entrada do último membro. Em todas, o cliente o trata como opaco: só devolve o que recebeu.
- `limit` fora da faixa, não inteiro ou vazio, e `cursor` que não é um UUID (nas listas de tarefas e de membros, que nenhuma página devolveu), respondem 400 [`validation_error`](pipeline-http.md#catálogo), com o campo em `errors`.
- A resposta não traz o total de itens nem o número de páginas.

### Como a página é lida

- A lista é ordenada pela chave primária. Os IDs são UUID v7, gerados pelo banco, e por isso seguem a ordem de criação.
- A query pede os registros com `id` maior que o cursor (`WHERE id > $cursor ORDER BY id LIMIT $limit + 1`), sem `OFFSET` e sem `COUNT(*)`. O custo de uma página não cresce com a posição dela na lista.
- A query pede um registro a mais que o `limit`. Ele não entra em `items`: só diz que existe uma página seguinte.
- Nenhum item se repete: cada página começa depois do último item da anterior.
- Um registro criado entre duas chamadas aparece nas páginas seguintes.
- A lista não é uma fotografia do banco. O `id` é gerado no `INSERT`, e o registro só fica visível no `COMMIT`: um registro cuja transação termina depois de a caminhada já ter passado pelo `id` dele não aparece nessa caminhada, só na próxima. Não use a caminhada como sincronização exata.

### Lista com outra ordenação

A [lista de tarefas](tarefas.md#get-tasks) é a única que o cliente ordena, por `?sort=`, e o exemplo de uma lista que não caminha só pelo `id`. A [lista de membros](organizacoes.md#listas) de uma organização é o exemplo mais simples, com uma ordem só: caminha por `(created_at, user_id)`, com o cursor `{ v, id }` de `apps/api/src/organizations/member-cursor.ts`. O que muda na de tarefas:

| Peça | Como fica |
|---|---|
| Ordem | Cada ordenação termina no `id`, que desempata: `newest` é `id DESC`; `oldest`, `id ASC`; `due`, `due_at ASC, id ASC`, e o PostgreSQL põe os prazos nulos no fim de uma ordem crescente. |
| Cursor | O `nextCursor` é o JSON `{ s, id }`, ou `{ s, id, v }` na ordenação `due`, em base64url: `s` é a ordenação, `id`, o da última tarefa da página, e `v`, o prazo dela em ISO 8601, ou `null`. Quem o monta e o lê é `encodeTaskCursor` e `decodeTaskCursor`, de `apps/api/src/tasks/tasks.cursor.ts`. |
| Validação | O schema da query decodifica o `cursor` e entrega um `TaskCursor` ao service. Um texto que não é um cursor, e um cursor de outra ordenação, respondem 400, com `path: "cursor"`. |
| Condição | Depois de um cursor `due` com prazo vêm as tarefas de prazo maior, as de mesmo prazo e `id` maior, e as sem prazo; depois de um sem prazo, só as sem prazo de `id` maior. É o `afterCursor()` do repositório. |
| Índice | `(organization_id, due_at, id)` atende a ordenação por prazo. |
| OpenAPI | `pageResponseSchema(taskResponseSchema, z.string())`: o cursor não é um UUID. |

- O custo de uma página continua sem crescer com a posição: não há `OFFSET`.
- Uma tarefa cujo prazo muda entre duas chamadas muda de posição, e pode aparecer de novo ou não aparecer na caminhada. O cliente que junta as páginas confere o `id`.
- O filtro e a busca não vão no cursor: o cliente manda os mesmos da página anterior.

### Tipos e funções da paginação

| Nome | Arquivo | Papel |
|---|---|---|
| `pageQuerySchema`, `PageQuery` | `apps/api/src/http/pagination.ts` | Schema Zod da query string. Usado só por controllers. |
| `searchQuerySchema` | `apps/api/src/http/pagination.ts` | Schema Zod de `?q=`, a parte de um texto a procurar: sem os espaços das pontas, até 200 caracteres, e vazio é o mesmo que ausente. A lista de tarefas, a contagem delas e a lista de membros o usam: `pageQuerySchema.extend({ q: searchQuerySchema })`. |
| `pageResponseSchema(item, cursor?)` | `apps/api/src/http/pagination.ts` | Schema Zod de `{ items, nextCursor }`, para declarar a resposta de uma lista no OpenAPI. Usado só por controllers. O `nextCursor` é um UUID; a lista cujo cursor não é o `id` do último item passa o schema dele em `cursor`. |
| `PageParams` | `apps/api/src/database/page.ts` | `{ limit, cursor? }`: o que services e repositórios recebem. A saída do `pageQuerySchema` tem esse formato. |
| `Page<T>` | `apps/api/src/database/page.ts` | `{ items, nextCursor }`. |
| `toPage(rows, limit, cursorOf?)` | `apps/api/src/database/page.ts` | Monta a página a partir das `limit + 1` linhas da query. O cursor é o `id` da última linha; linhas ordenadas por outra coluna montam o cursor em `cursorOf`, como os membros de uma organização: `toPage(rows, limit, (row) => encodeMemberCursor({ joinedAt: row.joinedAtText, userId: row.userId }))`. |
| `mapPage(page, fn)` | `apps/api/src/database/page.ts` | Converte os itens e mantém o cursor. |

Cada camada converte os itens para o seu tipo: o repositório devolve `Page` de linhas da tabela, o service devolve `Page` do tipo que a feature expõe, e o controller devolve `Page` da resposta, pelo mapper.

### Listas paginadas

| Rota | Itens |
|---|---|
| `GET /users` | Contas; veja [Usuários](usuarios.md#rotas). |
| `GET /organizations/:organizationId/tasks` | Tarefas da organização, com filtro por `?status=`, busca por `?q=` e ordenação por `?sort=`; o cursor é opaco. Veja [Tarefas](tarefas.md#get-tasks). |
| `GET /organizations` | Organizações de que a conta é membro, com o papel dela e as contagens de membros e de `owner`s; veja [Organizações](organizacoes.md#listas). |
| `GET /organizations/:organizationId/members` | Membros da organização, na ordem em que entraram, com busca por `?q=`, uma parte do email; o cursor é opaco. Veja [Organizações](organizacoes.md#listas). |
| `GET /organizations/:organizationId/invitations` | Convites pendentes da organização que não venceram; veja [Organizações](organizacoes.md#listas). |

Para paginar uma lista nova, veja [Paginar uma lista](../how-to/paginar-uma-lista.md).

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm db:generate` | Compara as tabelas com as migrations existentes e grava a diferença como uma migration nova em `apps/api/drizzle/`. Falha com `No schema files found` enquanto não existir nenhum `*.table.ts`. |
| `pnpm db:migrate` | Aplica ao banco de `DATABASE_URL` as migrations ainda não aplicadas, em ordem. Sem migration pendente, não faz nada. |
| `pnpm db:migrate:release` | O mesmo que `db:migrate`, com o código compilado e sem o Drizzle Kit: é o passo de release. Na imagem de produção, que não tem o pnpm, o comando é `node dist/database/migrate.cli.js`. |

Os dois primeiros rodam o Drizzle Kit, fora do Nest. Ele lê `apps/api/drizzle.config.ts` e carrega o `apps/api/.env` por conta própria; uma variável já definida no ambiente vence a do `apps/api/.env`.

### `db:migrate:release`

```bash
node dist/database/migrate.cli.js   # na imagem de produção
pnpm db:migrate:release             # na máquina local, depois de `pnpm build`
```

O Drizzle Kit é dependência de desenvolvimento e não existe na [imagem de produção](../../reference/entrega.md#imagem-de-produção). Este comando aplica as mesmas migrations com o `drizzle-orm`, e grava no mesmo registro (`drizzle.__drizzle_migrations`): um banco migrado por um dos comandos não tem nada pendente para o outro.

Como o `start:prod`, roda o código de `dist/`, mas sem subir o Nest. Na imagem de produção, o comando lê as variáveis da plataforma. O script `db:migrate:release` roda o mesmo arquivo com `--env-file-if-exists=.env`, a partir de `apps/api/`: carrega o `apps/api/.env`, quando o arquivo existe. Valida todas as variáveis da aplicação, não só `DATABASE_URL`: um release com ambiente inválido para aqui, antes de subir instância.

| Código de saída | Quando | Saída |
|---|---|---|
| 0 | As migrations pendentes foram aplicadas, ou não havia nenhuma. | `Migrations are up to date.` |
| 1 | Ambiente inválido, banco inacessível ou SQL que falhou. | O erro não capturado, com a pilha, na saída de erro. Com ambiente inválido, `Config validation error:` e uma linha por variável. |

Rode o comando uma vez por release, e não em cada instância. Duas execuções ao mesmo tempo não aplicam a mesma migration duas vezes: o comando segura um advisory lock do PostgreSQL enquanto migra, e a segunda espera a primeira terminar. Com o banco inacessível, o comando falha em 5 segundos.

## Migrations

Cada migration é uma pasta em `apps/api/drizzle/`, versionada no Git:

```
apps/api/drizzle/
  20261201185425_create_users/
    migration.sql
    snapshot.json
  20261201205807_create_refresh_tokens/
    migration.sql
    snapshot.json
  20261201225708_create_email_tokens/
    migration.sql
    snapshot.json
  20261201235245_create_tasks/
    migration.sql
    snapshot.json
```

| Item | Papel |
|---|---|
| Nome da pasta | Data e hora em UTC (`AAAAMMDDHHMMSS`) e o nome da migration. As pastas são aplicadas em ordem de nome. |
| `migration.sql` | O SQL aplicado. Pode ser revisado e editado antes de ser aplicado a algum banco. |
| `snapshot.json` | Estado que o Drizzle Kit usa para calcular a próxima migration. Não é editado à mão. |
| Tabela `drizzle.__drizzle_migrations` | Registro, no próprio banco, das migrations já aplicadas. |

Uma migration editada à mão leva um comentário SQL que diz o que mudou e por quê. Um exemplo é `add_assignee_to_tasks`, em que o `ON DELETE SET NULL` da chave do [responsável](tarefas.md#tabela-tasks) ganhou a lista de colunas, `("assignee_id")`, que o Drizzle Kit não escreve. O `snapshot.json` não guarda a lista: uma migration futura que recrie essa chave sai sem ela, e precisa da mesma edição.

## Arquivos

| Arquivo | Papel |
|---|---|
| `docker-compose.yml` | Serviço `postgres` do ambiente local. |
| `apps/api/drizzle.config.ts` | Configuração do Drizzle Kit: dialeto, caminho das tabelas, pasta das migrations e URL do banco. |
| `apps/api/drizzle/` | Migrations. A pasta é criada pela primeira migration. |
| `apps/api/src/config/database.config.ts` | Namespace `database`. |
| `apps/api/src/database/database.module.ts` | `DatabaseModule`: registra o banco com a URL do namespace `database` e a espera de 5 segundos por conexão, e o plugin transacional. Os testes trocam o namespace para conectar no banco deles; veja [Testes](testes.md). |
| `apps/api/src/database/database.ts` | Os tipos `Database` e `DatabaseAdapter`. |
| `apps/api/src/database/transactions.int-spec.ts` | Prova a transação entre dois repositórios: tudo ou nada dentro de `@Transactional()`, cada escrita por si fora dele. |
| `apps/api/src/database/migrations.ts` | `applyMigrations(pool)`: aplica as migrations de `apps/api/drizzle/`. Usado pelo passo de release e pelos bancos de teste. |
| `apps/api/src/database/migrate.cli.ts` | Comando `db:migrate:release`. |
| `apps/api/src/database/constraint-violation.ts` | `isConstraintViolation`, a procura que as duas funções abaixo dividem. |
| `apps/api/src/database/unique-violation.ts` | `isUniqueViolation`. |
| `apps/api/src/database/foreign-key-violation.ts` | `isForeignKeyViolation`. |
| `apps/api/src/database/like.ts` | `containsPattern`. |
| `apps/api/src/database/database.probe.ts` | `DatabaseProbe`, exportado pelo `DatabaseModule`: `ping()` falha quando o banco não responde. Usado por `GET /ready`; veja [Saúde e encerramento](saude.md). |

Para criar e aplicar uma migration, veja [Criar uma migration](../how-to/criar-migration.md). O motivo de usar PostgreSQL com Drizzle está no [ADR 0012](../../adr/0012-usar-postgresql-19-com-drizzle-em-repositorio-de-classe-concreta.md).
