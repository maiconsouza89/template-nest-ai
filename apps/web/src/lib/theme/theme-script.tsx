'use client';

import { applyTheme, readTheme, THEME_KEY } from './theme';
import { useThemeSync } from './use-theme';

// Puts the class of the stored choice on the `<html>` before the first
// paint, with the same functions the page uses, from their source. Without
// `localStorage`, the system theme.
const THEME_SCRIPT = `try{(${applyTheme.toString()})((${readTheme.toString()})(localStorage.getItem(${JSON.stringify(THEME_KEY)})),document.documentElement.classList)}catch(e){}`;

/**
 * The script of the theme, for the `<head>` of the root layout, as in the
 * guide of Next (Preventing flash before hydration, Themes): it runs on a
 * full load only; on the client, the type turns it into text, so React
 * does not warn about a script it renders.
 */
export function ThemeScript() {
  useThemeSync();
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
    />
  );
}
