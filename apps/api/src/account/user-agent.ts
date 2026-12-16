/** The browser and the system a user agent names, `null` each when not recognized. */
export interface UserAgentNames {
  browser: string | null;
  os: string | null;
}

// In order: the first match wins. Edge and Opera also say `Chrome/`, and
// Chrome also says `Safari/`.
const BROWSERS: ReadonlyArray<readonly [string, RegExp]> = [
  ['Edge', /\bEdg(?:e|A|iOS)?\//],
  ['Opera', /\bOPR\//],
  ['Firefox', /\b(?:Firefox|FxiOS)\//],
  ['Chrome', /\b(?:Chrome|CriOS)\//],
  ['Safari', /\bVersion\/.*\bSafari\//],
];

// Android also says `Linux`; the iPhone and the iPad, `Mac OS X`.
const SYSTEMS: ReadonlyArray<readonly [string, RegExp]> = [
  ['iPhone', /\biPhone\b/],
  ['iPad', /\biPad\b/],
  ['Android', /\bAndroid\b/],
  ['Windows', /\bWindows\b/],
  ['ChromeOS', /\bCrOS\b/],
  ['macOS', /\bMacintosh\b/],
  ['Linux', /\bLinux\b/],
];

const firstMatch = (
  candidates: ReadonlyArray<readonly [string, RegExp]>,
  userAgent: string,
): string | null =>
  candidates.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? null;

/**
 * The names of the browser and the system of a user agent, for a person to
 * recognize their sessions. The user agent is what the client claims: this
 * proves nothing.
 */
export function readUserAgent(userAgent: unknown): UserAgentNames {
  if (typeof userAgent !== 'string') return { browser: null, os: null };
  return {
    browser: firstMatch(BROWSERS, userAgent),
    os: firstMatch(SYSTEMS, userAgent),
  };
}
