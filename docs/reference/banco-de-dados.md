# Banco de dados

Referência do banco PostgreSQL: o serviço local, a conexão que a aplicação registra, os comandos de migration e os arquivos envolvidos.

## Versões

| Item | Versão | Observação |
|---|---|---|
| PostgreSQL | 19 | Imagem `postgres:19` no `docker-compose.yml`. |
| `drizzle-orm` | 1.0.0-rc.6 | Versão exata no `package.json` (release candidate). |
| `drizzle-kit` | 1.0.0-rc.6 | Versão exata; dependência de desenvolvimento. |
| `@nestjs/drizzle` | 0.0.2 | Versão exata. |
| `pg` | 8 | Driver. |

## Serviço local

`docker compose up -d --wait` sobe o serviço `postgres` e só retorna quando ele aceita conexões.

| Parâmetro | Valor |
|---|---|
| Usuário, senha e banco | `app`, `app` e `app` |
| Endereço no host | `127.0.0.1:5432` |
| Porta no host | `5432`, ou o valor de `POSTGRES_PORT` |
| Dados | volume `postgres-data` |
| URL correspondente | `postgres://app:app@localhost:5432/app` (a do `.env.example`) |

`POSTGRES_PORT` é lida só pelo Docker Compose, do shell ou do `.env`. Ao mudá-la, use a mesma porta em `DATABASE_URL`.

`docker compose down` para o serviço e mantém os dados. `docker compose down -v` apaga também o volume.

## Conexão

`DatabaseModule`, em `src/database/database.module.ts`, registra o banco com o `DrizzleModule` do `@nestjs/drizzle` e o driver `pg`. O `AppModule` o importa.

| Comportamento | Detalhe |
|---|---|
| Origem da URL | Campo `url` do namespace `database` (variável `DATABASE_URL`). Veja [Configuração](configuracao.md). |
| Pool | Um pool do `pg` por aplicação, com no máximo 10 conexões (padrão do driver). |
| Primeira conexão | Na primeira query. Subir a aplicação não abre conexão: ela sobe mesmo com o banco fora do ar. |
| Espera por conexão | 5 segundos. Passado o prazo, a query falha, com o banco inacessível ou com todas as conexões do pool ocupadas. |
| Fechamento | O pool é fechado em `app.close()`. |
| Migrations | A aplicação nunca aplica migrations ao subir. |

## Injeção

O banco é injetado com `@InjectDrizzle()`, em repositórios (`*.repository.ts`) e stores (`*.store.ts`):

```ts
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Database } from '../database/database.js';

@Injectable()
export class ExampleRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}
}
```

`Database`, de `src/database/database.ts`, é o tipo do banco injetado: o Drizzle sobre um pool do `pg`, acessível em `db.$client`.

O provider é global: nenhum módulo precisa importar o `DatabaseModule` para injetar o banco. Controllers e services não importam `drizzle-orm`, `pg` nem `@nestjs/drizzle`; as [regras de arquitetura](regras-de-arquitetura.md) reprovam o import.

## Tabelas

Cada feature declara as suas tabelas em `src/<feature>/<feature>.table.ts`. O Drizzle Kit lê todos os arquivos `src/**/*.table.ts`.

| Tabela | Arquivo | Documento |
|---|---|---|
| `users` | `src/users/users.table.ts` | [Usuários](usuarios.md) |
| `refresh_tokens`, `revoked_refresh_token_families` | `src/auth/refresh-tokens.table.ts` | [Autenticação](autenticacao.md#armazenamento) |
| `email_tokens` | `src/auth/email-tokens.table.ts` | [Verificação de email](verificacao-de-email.md#armazenamento) |
| `tasks` | `src/tasks/tasks.table.ts` | [Tarefas](tarefas.md#tabela-tasks) |

## Violação de unicidade

```ts
function isUniqueViolation(error: unknown, constraint: string): boolean
```

`isUniqueViolation`, de `src/database/unique-violation.ts`, diz se uma query falhou na constraint única `constraint` (erro `23505` do PostgreSQL). Procura em toda a cadeia de `cause`, porque o Drizzle embrulha o erro do driver.

O repositório grava e converte a violação num erro de domínio que estende `ConflictException`, em vez de consultar antes se o valor existe: duas requisições simultâneas passariam as duas pela consulta.

```ts
try {
  const [created] = await this.db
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

## Comandos

| Comando | O que faz |
|---|---|
| `npm run db:generate` | Compara as tabelas com as migrations existentes e grava a diferença como uma migration nova em `drizzle/`. Falha com `No schema files found` enquanto não existir nenhum `*.table.ts`. |
| `npm run db:migrate` | Aplica ao banco de `DATABASE_URL` as migrations ainda não aplicadas, em ordem. Sem migration pendente, não faz nada. |
| `npm run db:migrate:release` | O mesmo que `db:migrate`, com o código compilado e sem o Drizzle Kit: é o passo de release, que roda na imagem de produção. |

Os dois primeiros rodam o Drizzle Kit, fora do Nest. Ele lê `drizzle.config.ts` e carrega o `.env` por conta própria; uma variável já definida no ambiente vence a do `.env`.

### `db:migrate:release`

```bash
node --env-file-if-exists=.env dist/database/migrate.cli.js
```

O Drizzle Kit é dependência de desenvolvimento e não existe na [imagem de produção](imagem-docker.md). Este comando aplica as mesmas migrations com o `drizzle-orm`, e grava no mesmo registro (`drizzle.__drizzle_migrations`): um banco migrado por um dos comandos não tem nada pendente para o outro.

Como o `start:prod`, roda o código de `dist/`, mas sem subir o Nest. O script carrega o `.env`, quando o arquivo existe; na imagem de produção o comando é `node dist/database/migrate.cli.js`, com as variáveis da plataforma. Valida todas as variáveis da aplicação, não só `DATABASE_URL`: um release com ambiente inválido para aqui, antes de subir instância.

| Código de saída | Quando | Saída |
|---|---|---|
| 0 | As migrations pendentes foram aplicadas, ou não havia nenhuma. | `Migrations are up to date.` |
| 1 | Ambiente inválido, banco inacessível ou SQL que falhou. | O erro não capturado, com a pilha, na saída de erro. Com ambiente inválido, `Config validation error:` e uma linha por variável. |

Rode o comando uma vez por release, e não em cada instância. Duas execuções ao mesmo tempo não aplicam a mesma migration duas vezes: o comando segura um advisory lock do PostgreSQL enquanto migra, e a segunda espera a primeira terminar. Com o banco inacessível, o comando falha em 5 segundos.

## Migrations

Cada migration é uma pasta em `drizzle/`, versionada no Git:

```
drizzle/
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

## Arquivos

| Arquivo | Papel |
|---|---|
| `docker-compose.yml` | Serviço `postgres` do ambiente local. |
| `drizzle.config.ts` | Configuração do Drizzle Kit: dialeto, caminho das tabelas, pasta das migrations e URL do banco. |
| `drizzle/` | Migrations. A pasta é criada pela primeira migration. |
| `src/config/database.config.ts` | Namespace `database`. |
| `src/database/database.module.ts` | `DatabaseModule`: registra o banco com a URL do namespace `database` e a espera de 5 segundos por conexão. Os testes trocam o namespace para conectar no banco deles; veja [Testes](testes.md). |
| `src/database/database.ts` | O tipo `Database`. |
| `src/database/migrations.ts` | `applyMigrations(pool)`: aplica as migrations de `drizzle/`. Usado pelo passo de release e pelos bancos de teste. |
| `src/database/migrate.cli.ts` | Comando `db:migrate:release`. |
| `src/database/unique-violation.ts` | `isUniqueViolation`. |
| `src/database/database.probe.ts` | `DatabaseProbe`, exportado pelo `DatabaseModule`: `ping()` falha quando o banco não responde. Usado por `GET /ready`; veja [Saúde e encerramento](saude.md). |

Para criar e aplicar uma migration, veja [Criar uma migration](../how-to/criar-migration.md). O motivo de usar PostgreSQL com Drizzle está no [ADR 0012](../adr/0012-usar-postgresql-19-com-drizzle-em-repositorio-de-classe-concreta.md).
