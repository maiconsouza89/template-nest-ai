import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import type { Task } from '../task';
import { loadMoreTasksAction } from './actions';
import { TaskListView } from './task-list-view';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));
// The action of "Carregar mais" runs on the server: here, only what the list
// asks of it.
vi.mock('./actions', () => ({ loadMoreTasksAction: vi.fn() }));
// The toast of a success: here, its text and the query that leaves the URL.
vi.mock('@/components/feedback/notice-toast', () => ({
  NoticeToast: ({ message, params }: { message: string; params: string[] }) => (
    <output data-params={params.join()}>{message}</output>
  ),
}));

// The toggle of the bar of the page asks whether the window is the size of
// a phone: jsdom has no media queries.
beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
  // The chips watch the size of their line: jsdom measures nothing.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterAll(() => vi.unstubAllGlobals());

const ANA = {
  id: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
  name: 'Ana Souza',
  photoUrl: null,
};
const BIA = {
  id: '0198c0de-0000-7000-8000-000000000003',
  email: 'bia@example.com',
  name: null,
  photoUrl: null,
};

const task = (id: string, fields: Partial<Task>): Task => ({
  id,
  title: 'Tarefa',
  description: null,
  status: 'todo',
  dueAt: null,
  author: ANA,
  assignee: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  ...fields,
});

const REPORT = task('0198c0de-0000-7000-8000-0000000000b1', {
  title: 'Escrever o relatório',
  assignee: BIA,
  // 23:59 in Brasília.
  dueAt: '2026-12-25T02:59:00.000Z',
});
const CONTRACT = task('0198c0de-0000-7000-8000-0000000000b2', {
  title: 'Revisar contrato',
  status: 'done',
  author: null,
});
const MEETING = task('0198c0de-0000-7000-8000-0000000000b3', {
  title: 'Agendar a reunião',
  status: 'doing',
  dueAt: '2026-12-24T12:00:00.000Z',
});

const COUNTS = { all: 3, todo: 1, doing: 1, done: 1 };
const ORGANIZATION_ID = '0198c0de-0000-7000-8000-00000000a001';
// The page is read on 20/12/2026, at 09:00 in Brasília.
const NOW = new Date('2026-12-20T12:00:00.000Z');

/**
 * The view, with Acme, its counts, the newest first, read on 20/12/2026,
 * for an account that can invite, and no task by default.
 */
const renderView = (props: Partial<ComponentProps<typeof TaskListView>> = {}) =>
  render(
    <SidebarProvider>
      <TaskListView
        organizationId={ORGANIZATION_ID}
        organizationName="Acme"
        canInvite
        page={{ items: [], nextCursor: null }}
        now={NOW}
        counts={COUNTS}
        sort="newest"
        {...props}
      />
    </SidebarProvider>,
  );

const page = (...items: Task[]) => ({ items, nextCursor: null });
// In the bar of the page and floating: the CSS shows one of them.
const newTask = () => screen.getAllByRole('link', { name: 'Nova tarefa' });
const chips = () =>
  within(
    screen.getByRole('navigation', { name: 'Status das tarefas' }),
  ).getAllByRole('link');
const search = () => screen.getByRole('searchbox', { name: 'Buscar tarefas' });
const table = () => screen.getByRole('table');
// The list of the phone: in the page next to the table, the CSS shows one.
// The list of the phone, not the one of the breadcrumb.
const phoneList = () =>
  screen
    .getAllByRole('list')
    .filter((list) => !list.closest('[data-slot="breadcrumb"]'))[0];
const loadMore = () => screen.queryByRole('button', { name: 'Carregar mais' });
const hidden = (name: string) =>
  screen
    .getByRole('search')
    .querySelector<HTMLInputElement>(`input[type=hidden][name=${name}]`);

describe('TaskListView', () => {
  it('titles the page with the name of the organization, as text', () => {
    renderView({ organizationName: '<b>Acme</b>', page: page(REPORT) });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Tarefas da <b>Acme</b>',
    );
  });

  it('shows the tasks in a table of five columns', () => {
    renderView({ page: page(REPORT, CONTRACT, MEETING) });

    expect(
      within(table())
        .getAllByRole('columnheader')
        .map((head) => head.textContent),
    ).toEqual(['Título', 'Status', 'Responsável', 'Prazo', 'Autor']);
    const rows = within(table()).getAllByRole('row').slice(1);
    expect(
      rows.map((row) =>
        within(row)
          .getAllByRole('cell')
          .map((cell) => cell.textContent),
      ),
    ).toEqual([
      ['Escrever o relatório', 'A fazer', 'BISem nome', '24/12/2026', 'AS'],
      ['Revisar contrato', 'Concluída', 'Sem responsável', '—', ''],
      [
        'Agendar a reunião',
        'Em andamento',
        'Sem responsável',
        '24/12/2026 09:00',
        'AS',
      ],
    ]);
    expect(
      within(table())
        .getByRole('link', { name: 'Escrever o relatório' })
        .getAttribute('href'),
    ).toBe(`/tasks/${REPORT.id}`);
    expect(
      within(rows[0]).getByText('24/12/2026').getAttribute('dateTime'),
    ).toBe(REPORT.dueAt);
    expect(rows[1].querySelector('time')).toBeNull();
    expect(newTask().map((link) => link.getAttribute('href'))).toEqual([
      '/tasks/new',
      '/tasks/new',
    ]);
  });

  it('CA-11 has one link in each row, the title, covering the whole row', () => {
    renderView({ page: page(REPORT, CONTRACT) });

    for (const row of within(table()).getAllByRole('row').slice(1)) {
      const [link] = within(row).getAllByRole('link');
      expect(within(row).getAllByRole('link')).toHaveLength(1);
      expect(row.className).toContain('relative');
      expect(link.className).toContain('after:absolute');
      expect(link.className).toContain('after:inset-0');
    }
  });

  it('CA-12 shows the assignee by the name only, and the author only by the avatar, named in its cell', () => {
    renderView({ page: page(REPORT) });

    const cells = within(within(table()).getAllByRole('row')[1]).getAllByRole(
      'cell',
    );
    expect(cells[2].querySelector('[data-slot=person-email]')).toBeNull();
    expect(cells[4].getAttribute('aria-label')).toBe('Autor: Ana Souza');
    expect(cells[4].querySelector('[data-slot=avatar]')?.textContent).toBe(
      'AS',
    );
  });

  it('CA-13 names the cell of an author that was deleted, with its avatar', () => {
    renderView({ page: page(CONTRACT) });

    const cells = within(within(table()).getAllByRole('row')[1]).getAllByRole(
      'cell',
    );
    expect(cells[4].getAttribute('aria-label')).toBe('Autor: Conta excluída');
    expect(
      cells[4]
        .querySelector('[data-slot=deleted-avatar]')
        ?.getAttribute('aria-hidden'),
    ).toBe('true');
  });

  it('CA-02 puts "Nova tarefa" in the bar of the page, under the breadcrumb "Tarefas"', () => {
    renderView({ page: page(REPORT) });

    const [link] = newTask();
    const actions = link.closest('[data-slot="page-actions"]');
    expect(actions).not.toBeNull();
    // Only on the computer: on the phone, it floats.
    expect(actions?.className).toContain('max-md:hidden');
    const trail = screen.getByRole('navigation', {
      name: 'Trilha de navegação',
    });
    expect(
      within(trail).getByText('Tarefas').getAttribute('aria-current'),
    ).toBe('page');
  });

  it('marks each status with its badge', () => {
    renderView({ page: page(REPORT, MEETING, CONTRACT) });

    expect(
      ['A fazer', 'Em andamento', 'Concluída'].map((label) =>
        within(table())
          .getByText(label, { selector: '[data-slot=badge]' })
          .getAttribute('data-variant'),
      ),
    ).toEqual(['outline', 'secondary', 'default']);
  });

  it('CA-25 floats "Nova tarefa" on the phone, at the bottom right', () => {
    renderView({ page: page(REPORT) });

    const floating = newTask()[1];
    expect(floating.closest('[data-slot="page-actions"]')).toBeNull();
    expect(floating.className).toContain('fixed');
    expect(floating.className).toContain('right-4');
    expect(floating.className).toContain('bottom-4');
    expect(floating.className).toContain('md:hidden');
  });

  it('CA-10 has a chip for each status, with its count, every task chosen without a status', () => {
    renderView({ page: page(REPORT) });

    expect(
      chips().map((chip) => [
        chip.textContent,
        chip.getAttribute('href'),
        chip.getAttribute('aria-current'),
      ]),
    ).toEqual([
      ['Todas 3', '/tasks', 'page'],
      ['A fazer 1', '/tasks?status=todo', null],
      ['Em andamento 1', '/tasks?status=doing', null],
      ['Concluída 1', '/tasks?status=done', null],
    ]);
  });

  it('chooses the chip of the status, and keeps the search and the order in the chips', () => {
    renderView({
      page: page(CONTRACT),
      status: 'done',
      q: 'relat',
      sort: 'due',
    });

    expect(
      chips().map((chip) => [
        chip.getAttribute('href'),
        chip.getAttribute('aria-current'),
      ]),
    ).toEqual([
      ['/tasks?q=relat&sort=due', null],
      ['/tasks?status=todo&q=relat&sort=due', null],
      ['/tasks?status=doing&q=relat&sort=due', null],
      ['/tasks?status=done&q=relat&sort=due', 'page'],
    ]);
  });

  it('has the chips without the counts when they did not come', () => {
    renderView({ page: page(REPORT), counts: null });

    expect(chips().map((chip) => chip.textContent)).toEqual([
      'Todas',
      'A fazer',
      'Em andamento',
      'Concluída',
    ]);
  });

  it('searches the tasks, from the search of the URL', () => {
    renderView({ page: page(REPORT), q: 'relat' });

    expect(search().getAttribute('name')).toBe('q');
    expect(search().getAttribute('type')).toBe('search');
    expect(search().getAttribute('maxLength')).toBe('200');
    expect(search().getAttribute('placeholder')).toBe('Buscar tarefas');
    expect((search() as HTMLInputElement).value).toBe('relat');
    expect(screen.getByRole('button', { name: 'Buscar' })).toBeDefined();
    expect(screen.getByRole('search').getAttribute('action')).toBe('/tasks');
    expect(hidden('status')).toBeNull();
    expect(hidden('sort')).toBeNull();
  });

  it('keeps the tab and the order in the search', () => {
    renderView({ page: page(REPORT), status: 'todo', sort: 'due' });

    expect((search() as HTMLInputElement).value).toBe('');
    expect(hidden('status')?.value).toBe('todo');
    expect(hidden('sort')?.value).toBe('due');
  });

  it('CA-36 invites to create the first task and to invite the team, for who can invite', () => {
    renderView();

    expect(screen.getByText('Nenhuma tarefa ainda')).toBeDefined();
    expect(
      screen.getByText(
        'Crie a primeira tarefa da organização. Todos os membros veem e alteram as tarefas.',
      ),
    ).toBeDefined();
    expect(
      screen
        .getByRole('link', { name: 'Criar a primeira tarefa' })
        .getAttribute('href'),
    ).toBe('/tasks/new');
    expect(
      screen
        .getByRole('link', { name: 'Convidar o time' })
        .getAttribute('href'),
    ).toBe(`/organizations/${ORGANIZATION_ID}/members`);
    expect(screen.queryByRole('link', { name: 'Nova tarefa' })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(
      screen.queryByRole('navigation', { name: 'Status das tarefas' }),
    ).toBeNull();
    expect(screen.queryByRole('search')).toBeNull();
    expect(screen.queryByRole('button', { name: /^Ordenação/ })).toBeNull();
  });

  it('CA-37 invites only to create the first task, for who cannot invite', () => {
    renderView({ canInvite: false });

    expect(
      screen.getByRole('link', { name: 'Criar a primeira tarefa' }),
    ).toBeDefined();
    expect(screen.queryByRole('link', { name: 'Convidar o time' })).toBeNull();
  });

  it('tells no task was found in the tab, without clearing a search', () => {
    renderView({ status: 'done' });

    expect(screen.getByText('Nenhuma tarefa encontrada')).toBeDefined();
    expect(screen.queryByText('Nenhuma tarefa ainda')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Limpar busca' })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(chips()).toHaveLength(4);
    expect(newTask()).toHaveLength(2);
  });

  it('tells the search found nothing, and clears it, keeping the tab and the order', () => {
    renderView({ status: 'todo', q: '<b>relatório</b>', sort: 'due' });

    expect(screen.getByText('Nenhuma tarefa encontrada')).toBeDefined();
    expect(
      screen.getByText('Nenhuma tarefa tem “<b>relatório</b>” no título.'),
    ).toBeDefined();
    expect(
      screen.getByRole('link', { name: 'Limpar busca' }).getAttribute('href'),
    ).toBe('/tasks?status=todo&sort=due');
  });

  it('has none of the states of a cursor in the URL', () => {
    renderView({
      page: { items: [REPORT], nextCursor: REPORT.id },
      status: 'todo',
      q: 'relat',
    });

    expect(screen.queryByRole('link', { name: 'Próxima página' })).toBeNull();
    expect(
      screen.queryByRole('link', { name: 'Voltar à primeira página' }),
    ).toBeNull();
    expect(screen.queryByText(/Não há mais tarefas/)).toBeNull();
    expect(
      screen
        .getAllByRole('link')
        .some((link) => link.getAttribute('href')?.includes('cursor')),
    ).toBe(false);
  });

  it('loads more tasks while there is a next page', () => {
    renderView({ page: { items: [REPORT], nextCursor: REPORT.id } });

    expect(loadMore()?.hasAttribute('disabled')).toBe(false);
  });

  it('asks for the tasks after the cursor in the tab, the search and the order, and puts them below', async () => {
    vi.mocked(loadMoreTasksAction).mockResolvedValue({
      ok: true,
      items: [MEETING],
      nextCursor: null,
      now: NOW.toISOString(),
    });
    renderView({
      page: { items: [REPORT], nextCursor: 'after-report' },
      status: 'todo',
      q: 'tarefa',
      sort: 'oldest',
    });

    fireEvent.click(loadMore()!);

    expect(
      await within(table()).findByRole('link', { name: 'Agendar a reunião' }),
    ).toBeDefined();
    expect(loadMoreTasksAction).toHaveBeenCalledExactlyOnceWith(
      { status: 'todo', q: 'tarefa', sort: 'oldest' },
      'after-report',
      ORGANIZATION_ID,
    );
    expect(
      within(table())
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Escrever o relatório', 'Agendar a reunião']);
    expect(loadMore()).toBeNull();
  });

  it('has no "Carregar mais" on the last page', () => {
    renderView({ page: page(REPORT) });

    expect(loadMore()).toBeNull();
  });

  it('CA-15: marks the past due date of a task not done as overdue, at the instant the page was read', () => {
    // 19/12/2026, at 23:59 in Brasília: the due date without a time.
    const dueAt = '2026-12-20T02:59:00.000Z';
    const late = task('0198c0de-0000-7000-8000-0000000000c1', {
      title: 'Atrasada',
      status: 'todo',
      dueAt,
    });
    const done = task('0198c0de-0000-7000-8000-0000000000c2', {
      title: 'Feita',
      status: 'done',
      dueAt,
    });
    renderView({ page: page(late, done) });

    const [lateRow, doneRow] = within(table()).getAllByRole('row').slice(1);
    const dueOf = (row: HTMLElement) =>
      within(row).getAllByRole('cell')[3].textContent;
    expect(dueOf(lateRow)).toBe('19/12/2026 Vencido');
    expect(
      within(lateRow).getByText('Vencido').closest('.text-destructive'),
    ).not.toBeNull();
    expect(dueOf(doneRow)).toBe('19/12/2026');
    const [lateItem, doneItem] = within(phoneList()).getAllByRole('listitem');
    expect(lateItem.textContent).toContain('19/12/2026 Vencido');
    expect(doneItem.textContent).not.toContain('Vencido');
  });

  it('CA-24 shows each task in two lines on the phone, the whole item its link: the title, then the status, the due date and the assignee', () => {
    renderView({ page: page(REPORT, CONTRACT) });

    const items = within(phoneList()).getAllByRole('listitem');
    expect(
      items.map((item) =>
        Array.from(item.children, (line) => line.textContent),
      ),
    ).toEqual([
      ['Escrever o relatório', 'A fazer24/12/2026BIResponsável: Sem nome'],
      ['Revisar contrato', 'ConcluídaSem responsável'],
    ]);
    for (const item of items) {
      expect(within(item).getAllByRole('link')).toHaveLength(1);
      expect(item.className).toContain('relative');
      expect(within(item).getByRole('link').className).toContain(
        'after:inset-0',
      );
    }
    // The avatar is positioned, above the stretched link: a tap on it goes
    // through to the link.
    const avatar = items[0].querySelector('[data-slot=avatar]');
    expect(avatar?.closest('.pointer-events-none')).not.toBeNull();
    expect(
      within(items[0])
        .getByRole('link', { name: 'Escrever o relatório' })
        .getAttribute('href'),
    ).toBe(`/tasks/${REPORT.id}`);
    // The table is for the computer, the list for the phone.
    expect(table().parentElement?.closest('.hidden.md\\:block')).not.toBeNull();
    expect(phoneList().closest('.md\\:hidden')).not.toBeNull();
  });

  it('shows the order of the list, next to the search', () => {
    renderView({ page: page(REPORT), sort: 'due' });

    expect(
      screen.getByRole('button', { name: 'Ordenação: Prazo mais próximo' }),
    ).toBeDefined();
  });

  it('has no alert without a notice', () => {
    renderView({ page: page(REPORT) });

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells a success as a toast, taking the notice and the title out of the URL', () => {
    renderView({
      page: page(CONTRACT),
      notice: { variant: 'success', text: 'Tarefa <b>x</b> excluída' },
    });

    const notice = screen.getByRole('status');
    expect(notice.textContent).toBe('Tarefa <b>x</b> excluída');
    expect(notice.querySelector('b')).toBeNull();
    expect(notice.dataset.params).toBe('notice,title');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells an error as an alert, also with no task', () => {
    renderView({
      notice: { variant: 'error', text: 'A tarefa não existe mais.' },
    });

    expect(screen.getByRole('alert').textContent).toBe(
      'A tarefa não existe mais.',
    );
    expect(screen.queryByRole('status')).toBeNull();
  });
});
