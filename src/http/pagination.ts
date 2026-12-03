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

/**
 * The body of a list route, `{ items, nextCursor }`, for its OpenAPI
 * response: `@ApiOkResponse({ standardSchema: pageResponseSchema(item) })`.
 */
export function pageResponseSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    nextCursor: z
      .uuid()
      .nullable()
      .describe('The `cursor` of the next page; `null` on the last one.'),
  });
}
