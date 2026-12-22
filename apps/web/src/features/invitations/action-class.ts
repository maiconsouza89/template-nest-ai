// The look of the pages of an invitation, the one of the account pages: the
// texts muted, and the buttons one per line, as wide as the column, with
// the size of the approved frames.

/**
 * The column of the texts and the buttons of an invitation. Only its own
 * paragraphs are muted: an outline button takes the color of its parent.
 */
export const ACTIONS_CLASS =
  'flex flex-col gap-6 [&>p]:text-sm [&>p]:text-muted-foreground';

/** A button of an invitation. */
export const ACTION_CLASS = 'h-11 w-full rounded-sm text-base';
