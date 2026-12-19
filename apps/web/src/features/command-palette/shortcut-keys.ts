/** What a shortcut of the keyboard does. */
export type Shortcut = 'palette' | 'new-task' | 'shortcuts';

/** What of a `keydown` decides the shortcut. */
export type ShortcutKey = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'repeat' | 'isComposing' | 'target'
>;

// The types of `<input>` that take no text: a key there is not typed.
const NOT_TEXT = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

/**
 * Whether `element` takes the text typed: an `<input>` of text, a
 * `<textarea>`, a `<select>`, which finds an option by its letters, or an
 * editable element.
 */
export function isTextEntry(element: EventTarget | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  if (element instanceof HTMLInputElement) return !NOT_TEXT.has(element.type);
  return (
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement ||
    // As `isContentEditable`, which jsdom does not have: the attribute
    // passes to what is inside.
    element.closest('[contenteditable]:not([contenteditable="false"])') !== null
  );
}

/** Whether `platform`, of `navigator.platform`, is of an Apple system: ⌘. */
export const isMac = (platform: string) =>
  /Mac|iPhone|iPad|iPod/.test(platform);

/**
 * The shortcut of a `keydown`, or none. ⌘K or Ctrl+K open the palette,
 * also from a field. C opens a new task and ? the list of the shortcuts,
 * but not from a field, nor with Ctrl, ⌘ or Alt, nor as a key held down or
 * in the middle of a composition. None of them while a dialog or a menu is
 * open (`dialogOpen`): the caller tells apart the palette, which ⌘K closes.
 */
export function shortcutOf(
  event: ShortcutKey,
  { dialogOpen }: { dialogOpen: boolean },
): Shortcut | undefined {
  if (dialogOpen || event.repeat || event.isComposing) return undefined;
  const key = event.key.toLowerCase();
  if (event.ctrlKey || event.metaKey) {
    return key === 'k' && !event.altKey ? 'palette' : undefined;
  }
  if (event.altKey || isTextEntry(event.target)) return undefined;
  if (key === 'c') return 'new-task';
  if (event.key === '?') return 'shortcuts';
  return undefined;
}
