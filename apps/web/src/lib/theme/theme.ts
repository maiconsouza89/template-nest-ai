/**
 * The theme of the pages: light, dark, or the one of the operating system,
 * the default. A preference of the browser, kept in `localStorage`; the
 * server never knows it, so every page stays prerendered.
 */
export type Theme = 'light' | 'dark' | 'system';

/** The key of `localStorage` with the choice. Without it, the system theme. */
export const THEME_KEY = 'theme';

/**
 * The theme of a stored value: any value but `light` and `dark` is the
 * system theme. The inline script runs this same function, from its
 * source: it refers to nothing outside its body.
 */
export function readTheme(stored: string | null): Theme {
  return stored === 'light' || stored === 'dark' ? stored : 'system';
}

/**
 * Puts the class of `theme` on the `<html>`: `light` or `dark`, or neither
 * for the system theme, which globals.css follows by
 * `prefers-color-scheme`. Also run by the inline script, from its source.
 */
export function applyTheme(
  theme: Theme,
  classList: Pick<DOMTokenList, 'add' | 'remove'>,
): void {
  classList.remove('light', 'dark');
  if (theme !== 'system') classList.add(theme);
}
