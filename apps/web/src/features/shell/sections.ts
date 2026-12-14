/** The sections of the app, each with the paths under it. */
export type Section = 'home' | 'tasks' | 'organization' | 'account';

/** The name of each section: the links of the sidebar and the top bar. */
export const SECTION_TITLES: Record<Section, string> = {
  home: 'Início',
  tasks: 'Tarefas',
  organization: 'Organização',
  account: 'Conta',
};

// The path itself and the ones below it: `/tasks/new`, not `/taskss`.
const isUnder = (pathname: string, root: string) =>
  pathname === root || pathname.startsWith(`${root}/`);

/**
 * The section of `pathname`: the home only in `/`, the others in their path
 * and below it. None for a page outside them.
 */
export function sectionOf(pathname: string): Section | undefined {
  if (pathname === '/') return 'home';
  if (isUnder(pathname, '/tasks')) return 'tasks';
  if (isUnder(pathname, '/organizations')) return 'organization';
  if (isUnder(pathname, '/account')) return 'account';
  return undefined;
}
