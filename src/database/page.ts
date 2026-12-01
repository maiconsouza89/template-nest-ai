/** Which page of a list to read: `limit` rows after the row `cursor` names. */
export interface PageParams {
  limit: number;
  /** The id of the last row of the previous page. None reads the first page. */
  cursor?: string;
}

/** One page of a list. `nextCursor` is `null` on the last page. */
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}

/**
 * Builds a page from the rows of a query that asked for `limit + 1` rows in
 * id order: the extra row only says that there is a next page, so no
 * `COUNT(*)` is needed.
 */
export function toPage<T extends { id: string }>(
  rows: T[],
  limit: number,
): Page<T> {
  const items = rows.slice(0, limit);
  return {
    items,
    nextCursor: rows.length > limit ? items[items.length - 1].id : null,
  };
}

export function mapPage<T, U>(page: Page<T>, map: (item: T) => U): Page<U> {
  return { items: page.items.map(map), nextCursor: page.nextCursor };
}
