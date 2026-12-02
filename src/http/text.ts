import type { z } from 'zod';

/**
 * A text input that reaches a PostgreSQL `text` column, as a column value or
 * a query parameter: PostgreSQL stores no NUL character, so it is refused
 * here, or the query fails and the answer is a 500. Wrap the string schema
 * with its own rules: `text(z.string().trim().min(1).max(200))`.
 */
export const text = (schema: z.ZodString) =>
  schema.refine((value) => !value.includes('\u0000'), {
    error: 'expected no NUL character',
  });
