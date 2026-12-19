import type { Theme } from '@/lib/theme/theme';

/** The icon of an option, of the Lucide, by the name the Figma gives it. */
export type PaletteIcon =
  | 'house'
  | 'list-todo'
  | 'users'
  | 'mail'
  | 'user'
  | 'plus'
  | 'user-plus'
  | 'chevrons-up-down'
  | 'sun'
  | 'moon'
  | 'monitor';

/** What choosing an option does. */
export type PaletteTarget =
  | { kind: 'page'; href: string }
  | { kind: 'theme'; theme: Theme }
  | { kind: 'organizations' };

/** An option of "Ir para" or of "Ações". */
export interface PaletteItem {
  label: string;
  icon: PaletteIcon;
  target: PaletteTarget;
  /** The key of the shortcut of the option, shown beside it. */
  shortcut?: string;
}

/** What of the active organization decides the options. */
export interface PaletteOrganization {
  /** The active organization; none without one. */
  organizationId?: string;
  /** Whether the account may invite to it. */
  canInvite: boolean;
}

const page = (href: string): PaletteTarget => ({ kind: 'page', href });

/**
 * The options of "Ir para" and of "Ações", in their order: the pages and
 * the actions of an organization only with an active one, and the ones of
 * the invitations only for who may invite.
 */
export function paletteItems({
  organizationId,
  canInvite,
}: PaletteOrganization): {
  goTo: PaletteItem[];
  actions: PaletteItem[];
} {
  const home: PaletteItem = {
    label: 'Início',
    icon: 'house',
    target: page('/'),
  };
  const account: PaletteItem = {
    label: 'Conta',
    icon: 'user',
    target: page('/account'),
  };
  const themes: PaletteItem[] = [
    {
      label: 'Tema: Claro',
      icon: 'sun',
      target: { kind: 'theme', theme: 'light' },
    },
    {
      label: 'Tema: Escuro',
      icon: 'moon',
      target: { kind: 'theme', theme: 'dark' },
    },
    {
      label: 'Tema: Sistema',
      icon: 'monitor',
      target: { kind: 'theme', theme: 'system' },
    },
  ];
  if (organizationId === undefined) {
    return { goTo: [home, account], actions: themes };
  }

  const organization = `/organizations/${encodeURIComponent(organizationId)}`;
  const invitations = page(`${organization}/invitations`);
  return {
    goTo: [
      home,
      { label: 'Tarefas', icon: 'list-todo', target: page('/tasks') },
      {
        label: 'Membros',
        icon: 'users',
        target: page(`${organization}/members`),
      },
      ...(canInvite
        ? [{ label: 'Convites', icon: 'mail', target: invitations } as const]
        : []),
      account,
    ],
    actions: [
      {
        label: 'Nova tarefa',
        icon: 'plus',
        target: page('/tasks/new'),
        shortcut: 'C',
      },
      // The tab of the invitations, where its bar has "Convidar".
      ...(canInvite
        ? [
            {
              label: 'Convidar pessoa',
              icon: 'user-plus',
              target: invitations,
            } as const,
          ]
        : []),
      {
        label: 'Trocar de organização…',
        icon: 'chevrons-up-down',
        target: { kind: 'organizations' },
      },
      ...themes,
    ],
  };
}

/** Lowercase and without accents: how the filter compares the texts. */
const folded = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Whether `label` has `text` in it, trimmed, with no regard to case nor to
 * accents: "inicio" finds "Início". Any label has an empty text.
 */
export const matchesText = (label: string, text: string) =>
  folded(label).includes(folded(text.trim()));
