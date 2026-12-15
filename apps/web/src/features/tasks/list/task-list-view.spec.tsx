import { render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import type { Task } from '../task';
import { TaskListView } from './task-list-view';

const ANA = {
  id: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
};
const BIA = {
  id: '0198c0de-0000-7000-8000-000000000003',
  email: 'bia@example.com',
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

/** The view, with Acme, its counts, the newest first and no task by default. */
const renderView = (props: Partial<ComponentProps<typeof TaskListView>> = {}) =>
  render(
    <TaskListView
      organizationName="Acme"
      page={{ items: [], nextCursor: null }}
      counts={COUNTS}
      sort="newest"
      {...props}
    />,
  );

const page = (...items: Task[]) => ({ items, nextCursor: null });
const newTask = () => screen.getAllByRole('link', { name: 'Nova tarefa' });
const tabs = () => screen.getAllByRole('tab');
const search = () => screen.getByRole('searchbox', { name: 'Buscar tarefas' });
const nextPage = () => screen.queryByRole('link', { name: 'Próxima página' });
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

    const table = screen.getByRole('table');
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((head) => head.textContent),
    ).toEqual(['Título', 'Status', 'Responsável', 'Prazo', 'Autor']);
    const rows = within(table).getAllByRole('row').slice(1);
    expect(
      rows.map((row) =>
        within(row)
          .getAllByRole('cell')
          .map((cell) => cell.textContent),
      ),
    ).toEqual([
      [
        'Escrever o relatório',
        'A fazer',
        'Bbia@example.com',
        '24/12/2026',
        'Aana@example.com',
      ],
      [
        'Revisar contrato',
        'Concluída',
        'Sem responsável',
        '—',
        'Conta excluída',
      ],
      [
        'Agendar a reunião',
        'Em andamento',
        'Sem responsável',
        '24/12/2026 09:00',
        'Aana@example.com',
      ],
    ]);
    expect(
      screen
        .getByRole('link', { name: 'Escrever o relatório' })
        .getAttribute('href'),
    ).toBe(`/tasks/${REPORT.id}`);
    expect(
      within(rows[0]).getByText('24/12/2026').getAttribute('dateTime'),
    ).toBe(REPORT.dueAt);
    expect(rows[1].querySelector('time')).toBeNull();
    expect(newTask().map((link) => link.getAttribute('href'))).toEqual([
      '/tasks/new',
    ]);
  });

  it('marks each status with its badge', () => {
    renderView({ page: page(REPORT, MEETING, CONTRACT) });

    expect(
      ['A fazer', 'Em andamento', 'Concluída'].map((label) =>
        screen
          .getByText(label, { selector: '[data-slot=badge]' })
          .getAttribute('data-variant'),
      ),
    ).toEqual(['outline', 'secondary', 'default']);
  });

  it('has a tab for each status, with its count, every task chosen without a status', () => {
    renderView({ page: page(REPORT) });

    expect(
      tabs().map((tab) => [
        tab.textContent,
        tab.getAttribute('href'),
        tab.getAttribute('aria-selected'),
      ]),
    ).toEqual([
      ['Todas 3', '/tasks', 'true'],
      ['A fazer 1', '/tasks?status=todo', 'false'],
      ['Em andamento 1', '/tasks?status=doing', 'false'],
      ['Concluída 1', '/tasks?status=done', 'false'],
    ]);
  });

  it('chooses the tab of the status, and keeps the search and the order in the tabs, not the cursor', () => {
    renderView({
      page: page(CONTRACT),
      status: 'done',
      q: 'relat',
      sort: 'due',
      cursor: REPORT.id,
    });

    expect(
      tabs().map((tab) => [
        tab.getAttribute('href'),
        tab.getAttribute('aria-selected'),
      ]),
    ).toEqual([
      ['/tasks?q=relat&sort=due', 'false'],
      ['/tasks?status=todo&q=relat&sort=due', 'false'],
      ['/tasks?status=doing&q=relat&sort=due', 'false'],
      ['/tasks?status=done&q=relat&sort=due', 'true'],
    ]);
  });

  it('has the tabs without the counts when they did not come', () => {
    renderView({ page: page(REPORT), counts: null });

    expect(tabs().map((tab) => tab.textContent)).toEqual([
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

  it('invites to create the first task when the organization has none', () => {
    renderView();

    expect(screen.getByText('Nenhuma tarefa ainda')).toBeDefined();
    expect(
      screen.getByText(
        'Crie a primeira tarefa da organização. Todos os membros veem e alteram as tarefas.',
      ),
    ).toBeDefined();
    expect(newTask().map((link) => link.getAttribute('href'))).toEqual([
      '/tasks/new',
    ]);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('search')).toBeNull();
  });

  it('tells no task was found in the tab, without clearing a search', () => {
    renderView({ status: 'done' });

    expect(screen.getByText('Nenhuma tarefa encontrada')).toBeDefined();
    expect(screen.queryByText('Nenhuma tarefa ainda')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Limpar busca' })).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(tabs()).toHaveLength(4);
    expect(newTask()).toHaveLength(1);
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

  it('tells when there is no task after the cursor, and links back', () => {
    renderView({ status: 'todo', q: 'relat', cursor: REPORT.id });

    expect(screen.getByText(/Não há mais tarefas\./)).toBeDefined();
    expect(
      screen
        .getByRole('link', { name: 'Voltar à primeira página' })
        .getAttribute('href'),
    ).toBe('/tasks?status=todo&q=relat');
    expect(screen.queryByText(/Nenhuma tarefa/)).toBeNull();
  });

  it('links to the next page, with the tab, the search and the order', () => {
    renderView({
      page: { items: [REPORT], nextCursor: REPORT.id },
      status: 'todo',
      q: 'relat',
      sort: 'oldest',
    });

    expect(nextPage()?.getAttribute('href')).toBe(
      `/tasks?status=todo&q=relat&sort=oldest&cursor=${REPORT.id}`,
    );
  });

  it('has no link to the next page on the last one', () => {
    renderView({ page: page(REPORT) });

    expect(nextPage()).toBeNull();
  });

  it('has no alert without a notice', () => {
    renderView({ page: page(REPORT) });

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells a success as a status', () => {
    renderView({
      page: page(CONTRACT),
      notice: { variant: 'success', text: 'Tarefa <b>x</b> excluída' },
    });

    const notice = screen.getByRole('status');
    expect(notice.textContent).toBe('Tarefa <b>x</b> excluída');
    expect(notice.querySelector('b')).toBeNull();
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
