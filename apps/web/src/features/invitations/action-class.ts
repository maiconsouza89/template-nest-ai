// The look of the pages of an invitation, the one of the account pages: the
// texts centered and muted, and the buttons centered, one per line, with
// the size of the approved frames.

/**
 * The column of the texts and the buttons of an invitation. Only its own
 * paragraphs are muted: an outline button takes the color of its parent.
 */
export const ACTIONS_CLASS =
  'flex flex-col gap-6 [&>p]:text-center [&>p]:text-sm [&>p]:text-muted-foreground';

/** A button of an invitation. */
export const ACTION_CLASS = 'h-10 min-w-40 self-center';
