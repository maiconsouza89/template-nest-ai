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
