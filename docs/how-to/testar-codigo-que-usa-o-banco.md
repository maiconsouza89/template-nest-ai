# Testar código que usa o banco

Como escrever um teste de integração para um repositório, inclusive para uma corrida entre duas operações. O exemplo usa um `NotesRepository` com a tabela `notes`, cujo título é único.

Antes de começar:

- A tabela precisa ter migration em `drizzle/`: os bancos de teste são clonados de um banco que recebeu as migrations. Veja [Criar uma migration](criar-migration.md).
- O Docker precisa estar no ar: o banco é um PostgreSQL 19 em container.

## Teste de integração

1. Crie o arquivo ao lado do repositório, com o sufixo `.int-spec.ts`: `src/notes/notes.repository.int-spec.ts`.

2. Peça o banco do arquivo com `createTestDatabase`, entregue-o ao repositório e encerre o pool no `afterAll`:

   ```ts
   import { createTestDatabase } from '../../test/database/postgres-database.js';
   import type { Database } from '../database/database.js';
   import { notes as notesTable } from './notes.table.js';
   import { NotesRepository } from './notes.repository.js';

   describe('NotesRepository', () => {
     let db: Database;
     let notes: NotesRepository;

     beforeAll(async () => {
       db = await createTestDatabase();
       notes = new NotesRepository(db);
     });

     afterAll(async () => {
       await db.$client.end();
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

3. Rode a camada, ou só o arquivo:

   ```bash
   npm run test:int
   npx vitest run --project int src/notes/notes.repository.int-spec.ts
   ```

   Cada execução sobe um container `postgres:19` e o remove ao fim; a primeira numa máquina também baixa a imagem.

Os testes de um mesmo arquivo compartilham o banco. Use dados diferentes em cada teste, ou apague no `beforeEach` o que o teste anterior criou. Outros arquivos têm cada um o seu banco.

## Teste de uma corrida

Escreva um quando o comportamento depende de duas operações ao mesmo tempo: uma constraint que decide uma corrida, um lock, uma transação. Ele fica no mesmo `*.int-spec.ts`: o pool de `createTestDatabase` tem várias conexões, então as operações rodam de fato ao mesmo tempo.

```ts
it('creates one note when two requests send the same title at once', async () => {
  const create = () => notes.create({ title: 'Same' });

  const results = await Promise.allSettled([create(), create()]);

  const rejected = results.filter((result) => result.status === 'rejected');
  expect(rejected).toHaveLength(1);
  await expect(db.select().from(notesTable)).resolves.toHaveLength(1);
});
```

Para um teste em que uma operação precisa esperar o lock de outra, veja `untilWaitingForALock` em `src/users/users.repository.int-spec.ts`.

Os detalhes do banco dos testes estão em [Testes](../reference/testes.md).
