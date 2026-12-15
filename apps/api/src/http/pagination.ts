import { z } from 'zod';

/**
 * The query string of a list route: `?limit=&cursor=`. Its output is the
 * `PageParams` that services and repositories take.
 */
export const pageQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  // The `nextCursor` of the previous page: the id of its last item.
  cursor: z.uuid().optional(),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

/** A part of a text to look for, in `?q=`; blank is the same as none. */
export const searchQuerySchema = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((q) => q || undefined);

/**
 * The body of a list route, `{ items, nextCursor }`, for its OpenAPI
 * response: `@ApiOkResponse({ standardSchema: pageResponseSchema(item) })`.
 * A list whose cursor is not the id of its last item gives the schema of its
 * cursor.
 */
export function pageResponseSchema<T extends z.ZodType>(
  item: T,
  cursor: z.ZodType<string> = z.uuid(),
) {
  return z.object({
    items: z.array(item),
    nextCursor: cursor
      .nullable()
      .describe('The `cursor` of the next page; `null` on the last one.'),
  });
}
