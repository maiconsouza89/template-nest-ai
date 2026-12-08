/** The `searchParams` of a page, as Next gives them to it. */
export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/**
 * The token of the link of an email that opened the page, or empty: the
 * `token` of the URL, or the one of `name`.
 */
export const tokenOf = async (searchParams: SearchParams, name = 'token') => {
  const token = (await searchParams)[name];
  return typeof token === 'string' ? token : '';
};

/**
 * Whether the page was reached with `?notice=<notice>`: a success that
 * changes the page is told in the page it goes to.
 */
export const hasNotice = async (searchParams: SearchParams, notice: string) =>
  (await searchParams).notice === notice;
