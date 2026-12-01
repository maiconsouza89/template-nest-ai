# Testar código que usa o banco

Como escrever um teste de integração para um repositório e um teste de concorrência para uma corrida. O exemplo usa um `NotesRepository` com a tabela `notes`, cujo título é único.

Antes de começar, a tabela precisa ter migration em `drizzle/`: os bancos de teste são criados a partir das migrations. Veja [Criar uma migration](criar-migration.md).

## Teste de integração

1. Crie o arquivo ao lado do repositório, com o sufixo `.int-spec.ts`: `src/notes/notes.repository.int-spec.ts`.

2. Peça o banco do arquivo com `createTestDatabase` e entregue-o ao repositório:

   ```ts
   import { createTestDatabase } from '../../test/database/test-database.js';
   import type { Database } from '../database/database.js';
   import { NotesRepository } from './notes.repository.js';

   describe('NotesRepository', () => {
     let db: Database;
     let notes: NotesRepository;

     beforeAll(async () => {
       db = await createTestDatabase();
       notes = new NotesRepository(db);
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

Os testes de um mesmo arquivo compartilham o banco. Use dados diferentes em cada teste, ou apague no `beforeEach` o que o teste anterior criou. O pool desse banco não é encerrado pelo teste.

## Teste de concorrência

Escreva um quando o comportamento depende de duas operações ao mesmo tempo: uma constraint que decide uma corrida, um lock, uma transação. O Docker precisa estar no ar.

1. Crie o arquivo ao lado do repositório, com o sufixo `.concurrency-spec.ts`: `src/notes/notes.repository.concurrency-spec.ts`.

2. Peça o banco com `createPostgresDatabase` e dispare as operações juntas:

   ```ts
   import { createPostgresDatabase } from '../../test/database/postgres-database.js';
   import type { Database } from '../database/database.js';
   import { NotesRepository } from './notes.repository.js';

   describe('NotesRepository (concurrency)', () => {
     let db: Database;
     let notes: NotesRepository;

     beforeAll(async () => {
       db = await createPostgresDatabase();
       notes = new NotesRepository(db);
     });

     afterAll(async () => {
       await db.$client.end();
     });

     it('creates one note when two requests send the same title', async () => {
       const results = await Promise.allSettled([
         notes.create({ title: 'Same' }),
         notes.create({ title: 'Same' }),
       ]);

       expect(results.map((result) => result.status).sort()).toEqual([
         'fulfilled',
         'rejected',
       ]);
     });
   });
   ```

3. Rode a camada:

   ```bash
   npm run test:concurrency
   ```

   Cada execução sobe um container `postgres:19` e o remove ao fim; a primeira também baixa a imagem.

## Se o teste de integração travar

Um teste de integração ou e2e que falha com `timeout exceeded when trying to connect` fez uma query fora de uma transação que estava aberta: o banco desses testes tem uma conexão só. Passe a transação (`tx`) a toda query feita dentro dela.

Os detalhes de cada banco estão em [Testes](../reference/testes.md).
