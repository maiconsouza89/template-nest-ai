import { Injectable } from '@nestjs/common';
import { TransactionHost, Transactional } from '@nestjs-cls/transactional';
import type { TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import { pgTable, text } from 'drizzle-orm/pg-core';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database, DatabaseAdapter } from './database.js';

// Two tables of this file alone, each written by its own repository.
const authors = pgTable('transaction_test_authors', { name: text().notNull() });
const books = pgTable('transaction_test_books', { title: text().notNull() });

@Injectable()
class AuthorsRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  async create(name: string): Promise<void> {
    await this.txHost.tx.insert(authors).values({ name });
  }
}

@Injectable()
class BooksRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  // The column is NOT NULL: `null` makes the write fail.
  async create(title: string | null): Promise<void> {
    await this.txHost.tx.insert(books).values({ title: title as string });
  }
}

@Injectable()
class PublishingService {
  constructor(
    private readonly authorsRepository: AuthorsRepository,
    private readonly booksRepository: BooksRepository,
  ) {}

  @Transactional()
  async publishInTransaction(name: string, title: string | null) {
    await this.publish(name, title);
  }

  async publish(name: string, title: string | null): Promise<void> {
    await this.authorsRepository.create(name);
    await this.booksRepository.create(title);
  }
}

describe('transactions across providers', () => {
  let module: TestingModule;
  let db: Database;
  let service: PublishingService;

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      providers: [PublishingService, AuthorsRepository, BooksRepository],
    });
    db = testDatabase(module);
    service = module.get(PublishingService);
    await db.execute(sql`CREATE TABLE ${authors} (name text NOT NULL)`);
    await db.execute(sql`CREATE TABLE ${books} (title text NOT NULL)`);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    await db.delete(authors);
    await db.delete(books);
  });

  describe('inside @Transactional()', () => {
    it('persists the writes of both repositories', async () => {
      await service.publishInTransaction('Ana', 'Report');

      await expect(db.select().from(authors)).resolves.toEqual([
        { name: 'Ana' },
      ]);
      await expect(db.select().from(books)).resolves.toEqual([
        { title: 'Report' },
      ]);
    });

    it('persists nothing when the second write fails', async () => {
      await expect(
        service.publishInTransaction('Ana', null),
      ).rejects.toMatchObject({ cause: { code: '23502' } });

      await expect(db.select().from(authors)).resolves.toEqual([]);
      await expect(db.select().from(books)).resolves.toEqual([]);
    });
  });

  describe('outside @Transactional()', () => {
    it('commits each write on its own', async () => {
      await expect(service.publish('Ana', null)).rejects.toMatchObject({
        cause: { code: '23502' },
      });

      await expect(db.select().from(authors)).resolves.toEqual([
        { name: 'Ana' },
      ]);
      await expect(db.select().from(books)).resolves.toEqual([]);
    });
  });
});
