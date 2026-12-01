import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';

/** What `@InjectDrizzle()` injects: Drizzle over a `pg` pool. */
export type Database = NodePgDatabase & { $client: Pool };
