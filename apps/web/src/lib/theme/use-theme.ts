'use client';

import { useLayoutEffect, useSyncExternalStore } from 'react';
import { applyTheme, readTheme, type Theme, THEME_KEY } from './theme';

// Who reads the theme in this page: told when the choice changes.
const listeners = new Set<() => void>();

/** The stored choice; the system theme where `localStorage` is not there. */
function storedTheme(): Theme {
  try {
    return readTheme(localStorage.getItem(THEME_KEY));
  } catch {
    return 'system';
  }
}

/** Puts the class of `theme` on the `<html>`, and tells who reads it. */
function show(theme: Theme) {
  applyTheme(theme, document.documentElement.classList);
  listeners.forEach((listener) => listener());
}

// A choice made in another tab: the `storage` event only fires there.
function onStorage(event: StorageEvent) {
  if (event.key === THEME_KEY || event.key === null) show(storedTheme());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// On the server and in the hydration, the system theme: the server does
// not know the choice.
const serverTheme = (): Theme => 'system';

/**
 * Keeps the choice, or forgets it for the system theme, and puts the class
 * on the `<html>` at once, without a reload.
 */
function setTheme(theme: Theme) {
  try {
    if (theme === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Without `localStorage`, the choice lasts until the next load.
  }
  show(theme);
}

/** The theme chosen and the function that changes it. */
export function useTheme(): [Theme, (theme: Theme) => void] {
  return [useSyncExternalStore(subscribe, storedTheme, serverTheme), setTheme];
}

/**
 * Keeps the `<html>` in the stored choice, for a component mounted in
 * every page. Puts the class back before the paint: in development, the
 * remount of Strict Mode takes off the one the inline script put (guide of
 * Next, Preventing flash before hydration, Re-applying attributes in
 * development). And follows a choice made in another tab.
 */
export function useThemeSync(): void {
  useLayoutEffect(() => {
    applyTheme(storedTheme(), document.documentElement.classList);
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
}
