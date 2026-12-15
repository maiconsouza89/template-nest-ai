import { z } from 'zod';

/** The orders of the list: by creation, newest or oldest first, or by due date. */
export const TASK_SORTS = ['newest', 'oldest', 'due'] as const;
export type TaskSort = (typeof TASK_SORTS)[number];

/**
 * Where the previous page ended: its last task, and the due date the `due`
 * order walks by. The order it was made for travels with it, so a cursor of
 * one order is refused by another.
 */
export type TaskCursor =
  | { sort: 'newest' | 'oldest'; id: string }
  | { sort: 'due'; id: string; dueAt: Date | null };

// The JSON inside the cursor, with short keys: it travels in URLs.
const cursorSchema = z.discriminatedUnion('s', [
  z.object({ s: z.enum(['newest', 'oldest']), id: z.uuid() }),
  z.object({
    s: z.literal('due'),
    id: z.uuid(),
    // What `toISOString()` gives, years past 9999 included.
    v: z
      .string()
      .refine((v) => !Number.isNaN(Date.parse(v)))
      .nullable(),
  }),
]);

/** The opaque `nextCursor` of a page in `sort` order that ends on `row`. */
export function encodeTaskCursor(
  sort: TaskSort,
  row: { id: string; dueAt: Date | null },
): string {
  const json =
    sort === 'due'
      ? { s: sort, id: row.id, v: row.dueAt?.toISOString() ?? null }
      : { s: sort, id: row.id };
  return Buffer.from(JSON.stringify(json)).toString('base64url');
}

/** The cursor `text` holds, or `undefined` for what no page gave out. */
export function decodeTaskCursor(text: string): TaskCursor | undefined {
  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(text, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }
  const parsed = cursorSchema.safeParse(json);
  if (!parsed.success) return undefined;
  const cursor = parsed.data;
  return cursor.s === 'due'
    ? {
        sort: 'due',
        id: cursor.id,
        dueAt: cursor.v === null ? null : new Date(cursor.v),
      }
    : { sort: cursor.s, id: cursor.id };
}
