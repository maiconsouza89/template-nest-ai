import type { PoolConfig } from 'pg';

// How long a query waits for a connection, new or free in the pool, before it
// fails. Without it a request hangs for as long as the database is unreachable.
const CONNECTION_TIMEOUT_MS = 5_000;

/** How the app and its commands connect to the database at `url`. */
export function connectionOptions(url: string): PoolConfig {
  return {
    connectionString: url,
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  };
}
