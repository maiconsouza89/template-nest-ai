import { isConstraintViolation } from './constraint-violation.js';

// PostgreSQL's SQLSTATE for a broken foreign key.
const FOREIGN_KEY_VIOLATION = '23503';

/**
 * Tells whether a query failed on the foreign key `constraint`: the row it
 * points to does not exist. A repository writes and maps this to a domain
 * error, rather than looking the row up first: it could go in between.
 */
export function isForeignKeyViolation(
  error: unknown,
  constraint: string,
): boolean {
  return isConstraintViolation(error, FOREIGN_KEY_VIOLATION, constraint);
}
