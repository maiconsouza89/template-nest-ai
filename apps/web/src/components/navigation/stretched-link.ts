/**
 * The link of an item of a list that the whole item opens: its `::after`
 * covers the item, the nearest box with `relative`, so a click or a tap
 * anywhere on it follows the link, also without JavaScript and in another
 * tab, and the ring of its focus goes around the whole of it. Still the
 * only link there, for the keyboard and the screen reader.
 */
export const STRETCHED_LINK =
  'outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset';
