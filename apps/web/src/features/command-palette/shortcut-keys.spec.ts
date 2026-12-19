// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  isMac,
  isTextEntry,
  type ShortcutKey,
  shortcutOf,
} from './shortcut-keys';

/** A `keydown` of `key`, on the `<body>`, with no modifier. */
const press = (key: string, more: Partial<ShortcutKey> = {}): ShortcutKey => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  repeat: false,
  isComposing: false,
  target: document.body,
  ...more,
});

const closed = { dialogOpen: false };

/** An element of `html`, in the page. */
function element(html: string): HTMLElement {
  const template = document.createElement('div');
  template.innerHTML = html;
  const found = template.firstElementChild as HTMLElement;
  document.body.append(found);
  return found;
}

describe('shortcutOf', () => {
  it('opens the palette by ⌘K or Ctrl+K, also from a field', () => {
    const field = element('<input type="text">');
    expect(shortcutOf(press('k', { metaKey: true }), closed)).toBe('palette');
    expect(shortcutOf(press('k', { ctrlKey: true }), closed)).toBe('palette');
    expect(shortcutOf(press('K', { ctrlKey: true }), closed)).toBe('palette');
    expect(
      shortcutOf(press('k', { ctrlKey: true, target: field }), closed),
    ).toBe('palette');
  });

  it('opens a new task by C, and the shortcuts by ?', () => {
    expect(shortcutOf(press('c'), closed)).toBe('new-task');
    expect(shortcutOf(press('C'), closed)).toBe('new-task');
    expect(shortcutOf(press('?'), closed)).toBe('shortcuts');
  });

  it('does nothing with another key, or K alone', () => {
    expect(shortcutOf(press('x'), closed)).toBeUndefined();
    expect(shortcutOf(press('k'), closed)).toBeUndefined();
    expect(
      shortcutOf(press('k', { ctrlKey: true, altKey: true }), closed),
    ).toBeUndefined();
  });

  it('does nothing for C nor ? with Ctrl, ⌘ or Alt', () => {
    for (const modifier of ['ctrlKey', 'metaKey', 'altKey'] as const) {
      expect(shortcutOf(press('c', { [modifier]: true }), closed)).toBe(
        undefined,
      );
      expect(shortcutOf(press('?', { [modifier]: true }), closed)).toBe(
        undefined,
      );
    }
  });

  it('does nothing for C nor ? in a field', () => {
    for (const html of [
      '<input>',
      '<input type="search">',
      '<textarea></textarea>',
      '<select></select>',
      '<div contenteditable="true"></div>',
    ]) {
      const target = element(html);
      expect(shortcutOf(press('c', { target }), closed)).toBeUndefined();
      expect(shortcutOf(press('?', { target }), closed)).toBeUndefined();
    }
  });

  it('does nothing for a key held down or in a composition', () => {
    expect(shortcutOf(press('c', { repeat: true }), closed)).toBeUndefined();
    expect(
      shortcutOf(press('c', { isComposing: true }), closed),
    ).toBeUndefined();
    expect(
      shortcutOf(press('k', { ctrlKey: true, repeat: true }), closed),
    ).toBeUndefined();
  });

  it('does nothing with a dialog or a menu open', () => {
    const open = { dialogOpen: true };
    expect(shortcutOf(press('c'), open)).toBeUndefined();
    expect(shortcutOf(press('?'), open)).toBeUndefined();
    expect(shortcutOf(press('k', { ctrlKey: true }), open)).toBeUndefined();
  });
});

describe('isTextEntry', () => {
  it('is a field of text, a select or an editable element', () => {
    expect(isTextEntry(element('<input type="email">'))).toBe(true);
    expect(isTextEntry(element('<textarea></textarea>'))).toBe(true);
    expect(isTextEntry(element('<select></select>'))).toBe(true);
    expect(isTextEntry(element('<p contenteditable="true"></p>'))).toBe(true);
  });

  it('is not a button, a box to check, a link nor the body', () => {
    expect(isTextEntry(element('<button></button>'))).toBe(false);
    expect(isTextEntry(element('<input type="checkbox">'))).toBe(false);
    expect(isTextEntry(element('<a href="/">a</a>'))).toBe(false);
    expect(isTextEntry(document.body)).toBe(false);
    expect(isTextEntry(null)).toBe(false);
  });
});

describe('isMac', () => {
  it('tells the systems of Apple', () => {
    expect(isMac('MacIntel')).toBe(true);
    expect(isMac('iPhone')).toBe(true);
    expect(isMac('Win32')).toBe(false);
    expect(isMac('Linux x86_64')).toBe(false);
  });
});
