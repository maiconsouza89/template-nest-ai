import type { PGlite } from '@electric-sql/pglite';
import {
  createPgConfig,
  PglitePgConnection,
} from '@electric-sql/pglite/node-postgres';
import { Client, Pool, type ClientConfig, type PoolConfig } from 'pg';

/** The wire connection of one `pg` client, served by PGlite. */
function createConnection(pglite: PGlite): PglitePgConnection {
  const connection = new PglitePgConnection({ pglite });
  // `pg` sends a query's `types` along with its text. For Drizzle's builders
  // that is an object of type parsers, which the serializer of `pg` ignores
  // and PGlite's (0.6.1) fails on: it only takes the array of parameter type
  // OIDs. Without this, `db.select()`, `insert()` and `update()` all fail.
  const parse = connection.parse.bind(connection);
  connection.parse = (query: { types?: unknown }) =>
    parse({
      ...query,
      types: Array.isArray(query.types) ? query.types : undefined,
    });
  return connection;
}

/**
 * A `pg` pool over a PGlite instance, for the code that expects the driver of
 * production. PGlite has a single session, so the pool has one connection.
 */
export function createPglitePool(pglite: PGlite, options?: PoolConfig): Pool {
  // The pool drops a client whose query failed and opens another. Each gets
  // a connection of its own: on a shared one, the new client would receive
  // the `end` of the dropped one and fail its first query.
  class PgliteClient extends Client {
    constructor(config?: ClientConfig) {
      super({
        ...config,
        connection: createConnection(pglite),
      } as ClientConfig);
    }
  }
  return new Pool(
    Object.assign(createPgConfig(pglite), options, { Client: PgliteClient }),
  );
}
