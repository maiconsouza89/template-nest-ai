'use client';

import {
  Building2,
  Check,
  ChevronsUpDown,
  House,
  ListTodo,
  type LucideIcon,
  Mail,
  Monitor,
  Moon,
  Plus,
  Sun,
  User,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';
import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Kbd } from '@/components/ui/kbd';
import { switchDestination } from '@/lib/session/switch-destination';
import { useTheme } from '@/lib/theme/use-theme';
import {
  matchesText,
  type PaletteIcon,
  type PaletteItem,
  paletteItems,
} from './palette-items';
import {
  closePalette,
  openPalette,
  openShortcuts,
  paletteState,
  setSearch,
  showMain,
  showOrganizations,
  usePalette,
} from './palette-store';
import { shortcutOf } from './shortcut-keys';
import { ShortcutsDialog } from './shortcuts-dialog';

/** A task a search found. */
export interface PaletteTask {
  id: string;
  title: string;
  statusLabel: string;
}

/** The tasks a search found, or that it could not search. */
export type PaletteTaskSearch =
  { ok: true; items: PaletteTask[] } | { ok: false };

export interface CommandPaletteProps {
  /** The active organization; none without one. */
  organization?: { id: string; canInvite: boolean };
  /** The organizations of the account, to switch to. */
  organizations?: { id: string; name: string }[];
  /** Searches the tasks of the active organization, from the page `from`. */
  searchTasks?: (q: string, from: string) => Promise<PaletteTaskSearch>;
  /** Makes an organization the active one: `organizationId`, `redirectTo`. */
  chooseOrganization?: (formData: FormData) => Promise<void>;
}

const FIELD = 'Buscar tarefas, pessoas ou ações…';
/** The pause in the typing before a search. */
const SEARCH_DELAY_MS = 200;

const ICONS: Record<PaletteIcon, LucideIcon> = {
  house: House,
  'list-todo': ListTodo,
  users: Users,
  mail: Mail,
  user: User,
  plus: Plus,
  'user-plus': UserPlus,
  'chevrons-up-down': ChevronsUpDown,
  sun: Sun,
  moon: Moon,
  monitor: Monitor,
};

// The popups that, open, turn the shortcuts off: a dialog, the drawer of
// the menu on the phone included, a menu or the list of a Select.
const OPEN_POPUP =
  '[role="dialog"][data-open],[role="alertdialog"][data-open],[role="menu"][data-open],[role="listbox"][data-open]';

// The look of the CommandPalette of the Figma (446:2155): the heading of a
// group (448:2114) and an option of 44px (446:2154), marked by `accent`.
const GROUP =
  'p-0 **:[[cmdk-group-heading]]:px-3 **:[[cmdk-group-heading]]:pt-2 **:[[cmdk-group-heading]]:pb-1 **:[[cmdk-group-heading]]:font-normal';
const ITEM =
  'h-11 gap-3 px-3 in-data-[slot=dialog-content]:rounded-md! data-selected:bg-accent data-selected:text-accent-foreground';
const NOTE = 'px-3 py-3 text-sm text-muted-foreground';
const NOTHING = 'Nenhum resultado.';

/** Where the tasks a search found are. */
type TaskResults =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'found'; items: PaletteTask[] };

// What the search of the tasks tells while it searches and when it fails.
const SEARCH_NOTES: Partial<Record<TaskResults['status'], string>> = {
  loading: 'Buscando tarefas…',
  failed: 'Não foi possível buscar as tarefas.',
};

/** A search of the tasks, and what tells it apart from the ones before. */
interface TaskQuery {
  query: string;
  /**
   * The opening of the palette, the organization and the text: an answer
   * shows only for its own, never for the same text of another
   * organization or of an opening before.
   */
  key: string;
}

/**
 * The tasks of the search `current`, after a pause in the typing; a search
 * that answers after a newer one began is left out. `idle` without one.
 */
function useTaskSearch(
  current: TaskQuery | undefined,
  searchTasks: CommandPaletteProps['searchTasks'],
): TaskResults {
  const [answer, setAnswer] = useState<{
    key: string;
    search: PaletteTaskSearch;
  }>();
  const query = current?.query;
  const key = current?.key;

  useEffect(() => {
    if (!query || !key || !searchTasks) return;
    // Set when the search changes or the palette closes: the answer of this
    // one is then left out.
    let stale = false;
    const timer = setTimeout(() => {
      const keep = (search: PaletteTaskSearch) => {
        if (!stale) setAnswer({ key, search });
      };
      searchTasks(query, location.pathname + location.search).then(keep, () =>
        keep({ ok: false }),
      );
    }, SEARCH_DELAY_MS);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [query, key, searchTasks]);

  if (!query || !key || !searchTasks) return { status: 'idle' };
  if (!answer || answer.key !== key) return { status: 'loading' };
  return answer.search.ok
    ? { status: 'found', items: answer.search.items }
    : { status: 'failed' };
}

/**
 * The command palette, opened by ⌘K or Ctrl+K, or by the button of the
 * sidebar, and the list of the shortcuts, opened by ?; C opens a new task.
 * The palette goes to a page, runs an action, switches the organization or
 * the theme, and searches the tasks of the active organization. Without one,
 * it has neither its pages nor its actions, and searches nothing. Closing
 * it gives the focus back to who opened it.
 */
export function CommandPalette({
  organization,
  organizations = [],
  searchTasks,
  chooseOrganization,
}: CommandPaletteProps) {
  const { open, view, search, openings } = usePalette();
  const router = useRouter();
  const [, setTheme] = useTheme();
  const [, startTransition] = useTransition();
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (paletteState().open) {
        // Only ⌘K, which closes it: the rest is of the field.
        if (shortcutOf(event, { dialogOpen: false }) === 'palette') {
          event.preventDefault();
          closePalette();
        }
        return;
      }
      // The page is read only for a shortcut: not at each key typed.
      const shortcut =
        shortcutOf(event, { dialogOpen: false }) &&
        shortcutOf(event, {
          dialogOpen: document.querySelector(OPEN_POPUP) !== null,
        });
      if (!shortcut) return;
      event.preventDefault();
      if (shortcut === 'palette') openPalette();
      else if (shortcut === 'shortcuts') openShortcuts();
      else router.push('/tasks/new');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  // A new list, by another view, has its first option marked, and the
  // field has the focus, which a click on an option took.
  useEffect(() => {
    field.current?.focus();
  }, [view]);

  // Cut at the limit of the API by the action.
  const query = search.trim();
  const tasks = useTaskSearch(
    open && view === 'main' && organization && query
      ? { query, key: JSON.stringify([openings, organization.id, query]) }
      : undefined,
    searchTasks,
  );

  const { goTo, actions } = paletteItems({
    organizationId: organization?.id,
    canInvite: organization?.canInvite ?? false,
  });
  const matching = (items: PaletteItem[]) =>
    items.filter(({ label }) => matchesText(label, search));

  const go = (href: string) => {
    // The focus follows the new page.
    closePalette({ restoreFocus: false });
    router.push(href as Route);
  };

  const run = ({ target }: PaletteItem) => {
    if (target.kind === 'page') return go(target.href);
    if (target.kind === 'organizations') return showOrganizations();
    setTheme(target.theme);
    closePalette();
  };

  const choose = (organizationId: string) => {
    closePalette();
    if (organizationId === organization?.id || !chooseOrganization) return;
    const form = new FormData();
    form.set('organizationId', organizationId);
    const destination = switchDestination(
      location.pathname,
      new URLSearchParams(location.search),
    );
    if (destination) form.set('redirectTo', destination);
    startTransition(() => chooseOrganization(form));
  };

  // Backspace with the field empty goes back from the organizations.
  const onKeyDown = (event: KeyboardEvent) => {
    if (
      view === 'organizations' &&
      search === '' &&
      event.key === 'Backspace'
    ) {
      event.preventDefault();
      showMain();
    }
  };

  const renderItem = (item: PaletteItem) => {
    const Icon = ICONS[item.icon];
    return (
      <CommandItem
        key={item.label}
        value={item.label}
        onSelect={() => run(item)}
        aria-keyshortcuts={item.shortcut}
        className={ITEM}
      >
        <Icon aria-hidden />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.shortcut && <Kbd aria-hidden>{item.shortcut}</Kbd>}
      </CommandItem>
    );
  };

  const shownOrganizations = organizations.filter(({ name }) =>
    matchesText(name, search),
  );
  const shownGoTo = matching(goTo);
  const shownActions = matching(actions);
  const shownTasks = tasks.status === 'found' ? tasks.items : [];
  // What the search of the tasks tells while it has no options to show.
  const searchNote = SEARCH_NOTES[tasks.status];
  // What a screen reader is told, and the list shows: the search, or that
  // nothing was found, once it is known.
  const nothing =
    view === 'organizations'
      ? shownOrganizations.length === 0
      : shownGoTo.length + shownActions.length + shownTasks.length === 0;
  const told = searchNote ?? (nothing ? NOTHING : undefined);

  let content: ReactNode;
  if (view === 'organizations') {
    content = (
      <CommandGroup heading="Trocar de organização" className={GROUP}>
        {shownOrganizations.map(({ id, name }) => {
          const active = id === organization?.id;
          const Icon = active ? Check : Building2;
          return (
            <CommandItem
              key={id}
              value={`organization:${id}`}
              onSelect={() => choose(id)}
              // The check only shows it: the name says it.
              aria-label={active ? `${name}, ativa` : undefined}
              className={ITEM}
            >
              <Icon aria-hidden />
              <span className="min-w-0 flex-1 truncate">{name}</span>
            </CommandItem>
          );
        })}
      </CommandGroup>
    );
  } else {
    content = (
      <>
        {shownGoTo.length > 0 && (
          <CommandGroup heading="Ir para" className={GROUP}>
            {shownGoTo.map(renderItem)}
          </CommandGroup>
        )}
        {shownActions.length > 0 && (
          <CommandGroup heading="Ações" className={GROUP}>
            {shownActions.map(renderItem)}
          </CommandGroup>
        )}
        {/* Told to a screen reader by the status of the palette. */}
        {searchNote && (
          <div aria-hidden className={NOTE}>
            {searchNote}
          </div>
        )}
        {shownTasks.length > 0 && (
          <CommandGroup heading="Tarefas" className={GROUP}>
            {shownTasks.map(({ id, title, statusLabel }) => (
              <CommandItem
                key={id}
                value={`task:${id}`}
                onSelect={() => go(`/tasks/${encodeURIComponent(id)}`)}
                className={ITEM}
              >
                <ListTodo aria-hidden />
                <span className="min-w-0 flex-1 truncate">{title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {statusLabel}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </>
    );
  }

  return (
    <>
      <CommandDialog
        open={open}
        onOpenChange={(next) => {
          if (!next) closePalette();
        }}
        // Back to who opened it; after a navigation, nowhere.
        finalFocus={() => {
          const { opener, restoreFocus } = paletteState();
          if (!restoreFocus) return false;
          return opener?.isConnected ? opener : true;
        }}
        // 640px wide, 110px from the top, as in the Figma; on the phone,
        // 16px from each side.
        className="top-27.5 bottom-auto mt-0 max-w-[calc(100%-2rem)] gap-0 shadow-lg motion-reduce:animate-none! sm:max-w-160"
      >
        <Command
          key={view}
          label={FIELD}
          shouldFilter={false}
          vimBindings={false}
          onKeyDown={onKeyDown}
          className="rounded-none! p-0"
        >
          <CommandInput
            ref={field}
            placeholder={FIELD}
            value={search}
            onValueChange={setSearch}
          />
          <CommandList className="max-h-[min(35rem,calc(100dvh-14rem))] scroll-py-2 p-2">
            {/* Only once the search answered: before, it is not known.
                Told to a screen reader by the status of the palette. */}
            {told === NOTHING && (
              <div aria-hidden className={`${NOTE} text-center`}>
                {NOTHING}
              </div>
            )}
            {content}
          </CommandList>
          {/* In the page before the search, for a screen reader to tell
              each change of it: searching, failed, or nothing found. Its
              text stays the same while the typing goes on, so it is not
              told again at each key. Out of the list, where only options
              and groups go. */}
          <div role="status" className="sr-only">
            {told}
          </div>
          <PaletteKeys />
        </Command>
      </CommandDialog>
      <ShortcutsDialog />
    </>
  );
}

/** The keys of the palette, at its foot. */
function PaletteKeys() {
  const hint = (keys: string[], label: string) => (
    <span className="flex items-center gap-1">
      {keys.map((key) => (
        <Kbd key={key}>{key}</Kbd>
      ))}
      <span>{label}</span>
    </span>
  );
  return (
    <div className="flex h-10 shrink-0 items-center gap-4 border-t bg-muted px-4 text-xs text-muted-foreground">
      {hint(['↑', '↓'], 'navegar')}
      {hint(['↵'], 'abrir')}
      {hint(['esc'], 'fechar')}
    </div>
  );
}
