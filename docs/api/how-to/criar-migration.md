# Criar uma migration

Como levar uma mudança de tabela ao banco: gerar o SQL, revisá-lo e aplicá-lo. O exemplo cria a tabela `notes`.

Antes de começar, o banco local precisa estar no ar (`docker compose up -d --wait`) e o `apps/api/.env` precisa ter `DATABASE_URL`.

1. Declare ou altere a tabela no arquivo `*.table.ts` da feature. Para uma tabela nova, crie `apps/api/src/notes/notes.table.ts`:

   ```ts
   import { sql } from 'drizzle-orm';
   import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

   export const notes = pgTable('notes', {
     id: uuid().primaryKey().default(sql`uuidv7()`),
     title: text().notNull(),
     createdAt: timestamp('created_at', { withTimezone: true })
       .notNull()
       .defaultNow(),
   });
   ```

2. Gere a migration, com um nome que diga o que mudou:

   ```bash
   pnpm db:generate --name=create_notes
   ```

   O comando grava `apps/api/drizzle/<data e hora>_create_notes/migration.sql` e o `snapshot.json` ao lado.

3. Leia o `migration.sql`. Confira principalmente renomeações de coluna ou de tabela, que podem sair como remoção seguida de criação.

   ```sql
   CREATE TABLE "notes" (
   	"id" uuid PRIMARY KEY DEFAULT uuidv7(),
   	"title" text NOT NULL,
   	"created_at" timestamp with time zone DEFAULT now() NOT NULL
   );
   ```

4. Aplique ao banco local:

   ```bash
   pnpm db:migrate
   ```

5. Inclua a pasta inteira da migration no commit, junto com a mudança do `*.table.ts`.

## Corrigir uma migration

Uma migration que nenhum banco compartilhado aplicou pode ser refeita: apague a pasta dela, ajuste a tabela e rode `pnpm db:generate` de novo. No banco local, recrie os dados com `docker compose down -v` e suba o serviço outra vez.

Uma migration já aplicada em outro ambiente não é apagada nem editada. Corrija com uma migration nova.

## Em produção

A aplicação não aplica migrations ao subir. Rode o passo de release, com as variáveis do ambiente, antes de subir as instâncias da versão nova:

```bash
node dist/database/migrate.cli.js
```

Na imagem de produção, é o comando do container: veja [Rodar a imagem de produção](rodar-a-imagem-de-producao.md). O `pnpm db:migrate` não serve ali, porque o Drizzle Kit é dependência de desenvolvimento.

Os comandos, a estrutura da pasta `apps/api/drizzle/` e a conexão estão em [Banco de dados](../reference/banco-de-dados.md).
