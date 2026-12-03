// PostgreSQL's SQLSTATE for a broken unique constraint.
const UNIQUE_VIOLATION = '23505';

/**
 * Tells whether a query failed on the unique constraint `constraint`. A
 * repository inserts and maps this to a `ConflictException`, rather than looking
 * the value up first: two concurrent requests would both pass the lookup.
 */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  // Drizzle wraps the error of the driver: walk the causes.
  for (let e = error; e instanceof Error; e = e.cause) {
    const { code, constraint: broken } = e as Error & {
      code?: unknown;
      constraint?: unknown;
    };
    if (code === UNIQUE_VIOLATION && broken === constraint) return true;
  }
  return false;
}
