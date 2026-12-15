import { isConstraintViolation } from './constraint-violation.js';

// PostgreSQL's SQLSTATE for a broken unique constraint.
const UNIQUE_VIOLATION = '23505';

/**
 * Tells whether a query failed on the unique constraint `constraint`. A
 * repository inserts and maps this to a `ConflictException`, rather than looking
 * the value up first: two concurrent requests would both pass the lookup.
 */
export function isUniqueViolation(error: unknown, constraint: string): boolean {
  return isConstraintViolation(error, UNIQUE_VIOLATION, constraint);
}
