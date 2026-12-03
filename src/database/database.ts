import type { TransactionalAdapterDrizzleOrm } from '@nestjs-cls/transactional-adapter-drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

/** What `@InjectDrizzle()` injects: Drizzle over a `pg` pool. */
export type Database = NodePgDatabase & { $client: Pool };

/**
 * The type argument of the `TransactionHost` a repository or store injects:
 * `TransactionHost<DatabaseAdapter>`. Its `tx` is the transaction opened by
 * `@Transactional()`, or the client itself outside one, where each query
 * commits on its own.
 */
export type DatabaseAdapter = TransactionalAdapterDrizzleOrm<NodePgDatabase>;
