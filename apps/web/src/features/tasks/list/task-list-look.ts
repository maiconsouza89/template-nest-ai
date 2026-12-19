// The classes the parts of the list of the tasks share.

/**
 * The link of a task, in the table and in the list: its `::after` covers
 * the row or the item, the nearest box with `relative`, so a click anywhere
 * on it opens the task, also without JavaScript and in another tab, and the
 * ring of its focus goes around the whole of it. Still the only link there,
 * for the keyboard and the screen reader.
 */
export const TASK_LINK =
  'font-medium outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset';

/** What has a tooltip in a row, above its link, for the pointer to reach it. */
export const ABOVE_TASK_LINK = 'relative z-10';

/** A control of the list: 44px tall on the phone, 36px on the computer. */
export const CONTROL_HEIGHT = 'h-11 md:h-9';
