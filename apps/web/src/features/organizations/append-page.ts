/**
 * The items in sight with the ones of `page` below them, each once, by
 * `idOf`: one already in sight, as one that moved between two readings,
 * stays where it is.
 */
export function appendPage<Item>(
  shown: Item[],
  page: Item[],
  idOf: (item: Item) => string,
): Item[] {
  const ids = new Set(shown.map(idOf));
  return [...shown, ...page.filter((item) => !ids.has(idOf(item)))];
}
