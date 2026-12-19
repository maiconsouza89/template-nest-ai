/**
 * Whether the sidebar was collapsed, from `document.cookie`: the cookie
 * `sidebar_state` that the shadcn sidebar writes, `false` when collapsed.
 * Without it, open. The inline script runs this same function, from its
 * source: it refers to nothing outside its body.
 */
export function isSidebarCollapsed(cookie: string): boolean {
  return /(?:^|;\s*)sidebar_state=false(?:;|$)/.test(cookie);
}

/** The same check, as an expression of an inline script. */
export const COLLAPSED_EXPRESSION = `(${isSidebarCollapsed.toString()})(document.cookie)`;
