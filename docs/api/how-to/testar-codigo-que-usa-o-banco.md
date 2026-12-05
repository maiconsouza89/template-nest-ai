# Testar código que usa o banco

Como escrever um teste de integração para um repositório, com um caso por comportamento de cada método, inclusive para uma corrida entre duas operações. O exemplo usa um `NotesRepository` com a tabela `notes`, cujo título é único.

Antes de começar:

- A tabela precisa ter migration em `apps/api/drizzle/`: os bancos de teste são clonados de um banco que recebeu as migrations. Veja [Criar uma migration](criar-migration.md).
- O Docker precisa estar no ar: o banco é um PostgreSQL 19 em container.

## Teste de integração

1. Crie o arquivo ao lado do repositório, com o sufixo `.int-spec.ts`: `apps/api/src/notes/notes.repository.int-spec.ts`.

2. Monte um módulo com o repositório sobre o banco do arquivo com `createTestDatabaseModule`, pegue dele o repositório e o client, e feche o módulo no `afterAll`:

   ```ts
   import type { TestingModule } from '@nestjs/testing';
   import {
     createTestDatabaseModule,
     testDatabase,
   } from '../../test/database/postgres-database.js';
   import type { Database } from '../database/database.js';
   import { notes as notesTable } from './notes.table.js';
   import { NotesRepository } from './notes.repository.js';

   describe('NotesRepository', () => {
     let module: TestingModule;
     let db: Database;
     let notes: NotesRepository;

     beforeAll(async () => {
       module = await createTestDatabaseModule({
         providers: [NotesRepository],
       });
       db = testDatabase(module);
       notes = module.get(NotesRepository);
     });

     afterAll(async () => {
       await module.close();
     });

     beforeEach(async () => {
       await db.delete(notesTable);
     });

     it('finds a note by its title', async () => {
       const created = await notes.create({ title: 'First' });

       await expect(notes.findByTitle('First')).resolves.toEqual(created);
     });
   });
   ```

   O módulo é o `DatabaseModule` da aplicação mais os `providers` (e os módulos de `imports`) que o teste passa: o repositório recebe o mesmo `TransactionHost` que em produção. O `db` é o client, para o teste preparar e conferir as tabelas. Um provider que o repositório ou o store injeta entra em `providers` também; os stores de `apps/api/src/auth/` recebem `authenticationStorageProvider()`, de `apps/api/test/authentication-storage.ts`.

3. Rode a camada, ou só o arquivo:

   ```bash
   pnpm test:int
   pnpm --filter api exec vitest run --project int src/notes/notes.repository.int-spec.ts
   ```

   Cada execução sobe um container `postgres:19` e o remove ao fim; a primeira numa máquina também baixa a imagem.

Os testes de um mesmo arquivo compartilham o banco. Use dados diferentes em cada teste, ou apague no `beforeEach` o que o teste anterior criou. Outros arquivos têm cada um o seu banco.

## Teste de uma corrida

Escreva um quando o comportamento depende de duas operações ao mesmo tempo: uma constraint que decide uma corrida, um lock, uma transação. Ele fica no mesmo `*.int-spec.ts`: o pool do módulo tem várias conexões, então as operações rodam de fato ao mesmo tempo.

```ts
it('creates one note when two requests send the same title at once', async () => {
  const create = () => notes.create({ title: 'Same' });

  const results = await Promise.allSettled([create(), create()]);

  const rejected = results.filter((result) => result.status === 'rejected');
  expect(rejected).toHaveLength(1);
  await expect(db.select().from(notesTable)).resolves.toHaveLength(1);
});
```

## Teste de uma transação

Um método com `@Transactional()` é testado aqui também, com o service e os repositórios em `createTestDatabaseModule`: faça a segunda escrita falhar e confira que a primeira não ficou. O `apps/api/src/database/transactions.int-spec.ts` é o exemplo. Veja [Gravar por duas features numa transação](gravar-por-duas-features-numa-transacao.md#teste).

Os detalhes do banco dos testes estão em [Testes](../reference/testes.md).
