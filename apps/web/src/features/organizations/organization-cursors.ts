import type { SearchParams } from '@/lib/search-params';

const CURSORS = ['membersCursor', 'invitationsCursor'] as const;

/** Where the lists of the page of an organization are: their cursors. */
export type Cursors = Partial<Record<(typeof CURSORS)[number], string>>;

/**
 * The cursors of the lists of the page in the URL, only the ones there, for
 * the links of an action to keep the lists in sight.
 */
export async function cursorsOf(searchParams: SearchParams): Promise<Cursors> {
  const query = await searchParams;
  const cursors: Cursors = {};
  for (const name of CURSORS) {
    const cursor = query[name];
    // The same name many times is not a cursor of the page.
    if (typeof cursor === 'string' && cursor) cursors[name] = cursor;
  }
  return cursors;
}
