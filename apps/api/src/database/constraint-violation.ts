/**
 * Tells whether a query failed with the SQLSTATE `code` on the constraint
 * `constraint`. Drizzle wraps the error of the driver: the causes are walked.
 */
export function isConstraintViolation(
  error: unknown,
  code: string,
  constraint: string,
): boolean {
  for (let e = error; e instanceof Error; e = e.cause) {
    const { code: failed, constraint: broken } = e as Error & {
      code?: unknown;
      constraint?: unknown;
    };
    if (failed === code && broken === constraint) return true;
  }
  return false;
}
