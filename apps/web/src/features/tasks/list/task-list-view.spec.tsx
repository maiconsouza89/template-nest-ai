import { render, screen, within } from '@testing-library/react';
import type { Task } from '../task';
import { TaskListView } from './task-list-view';

const task = (id: string, fields: Partial<Task>): Task => ({
  id,
  title: 'Tarefa',
  description: null,
  status: 'todo',
  dueAt: null,
  author: {
    id: '0198c0de-0000-7000-8000-000000000001',
    email: 'ana@example.com',
  },
  assignee: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  ...fields,
});

const REPORT = task('0198c0de-0000-7000-8000-0000000000b1', {
  title: 'Escrever o relatório',
  dueAt: '2026-12-24T12:00:00.000Z',
});
const CONTRACT = task('0198c0de-0000-7000-8000-0000000000b2', {
  title: 'Revisar contrato',
  status: 'done',
});

const newTask = () => screen.getByRole('link', { name: 'Nova tarefa' });
const filterLinks = () =>
  within(
    screen.getByRole('navigation', { name: 'Filtrar por status' }),
  ).getAllByRole('link');
const nextPage = () => screen.queryByRole('link', { name: 'Próxima página' });

describe('TaskListView', () => {
  it('titles the page with the name of the organization', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [], nextCursor: null }}
      />,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Tarefas da Acme',
    );
  });

  it('shows the name of the organization as text', () => {
    render(
      <TaskListView
        organizationName="<b>Acme</b>"
        page={{ items: [], nextCursor: null }}
      />,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Tarefas da <b>Acme</b>',
    );
  });

  it('lists each task, a link to it, with the status and the due date', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [REPORT, CONTRACT], nextCursor: null }}
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Escrever o relatórioA fazerPrazo: 24/12/2026 09:00',
      'Revisar contratoConcluída',
    ]);
    expect(
      screen
        .getByRole('link', { name: 'Escrever o relatório' })
        .getAttribute('href'),
    ).toBe(`/tasks/${REPORT.id}`);
    expect(
      screen
        .getByRole('link', { name: 'Revisar contrato' })
        .getAttribute('href'),
    ).toBe(`/tasks/${CONTRACT.id}`);
    expect(newTask().getAttribute('href')).toBe('/tasks/new');
    expect(screen.queryByText('Nenhuma tarefa nesta organização.')).toBeNull();
  });

  it('tells when the organization has no task', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [], nextCursor: null }}
      />,
    );

    expect(screen.getByText('Nenhuma tarefa nesta organização.')).toBeDefined();
    expect(screen.queryByRole('list')).toBeNull();
    expect(newTask().getAttribute('href')).toBe('/tasks/new');
  });

  it('filters by status, with every task chosen without a status', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [REPORT], nextCursor: null }}
      />,
    );

    expect(
      filterLinks().map((link) => [
        link.textContent,
        link.getAttribute('href'),
        link.getAttribute('aria-current'),
      ]),
    ).toEqual([
      ['Todas', '/tasks', 'page'],
      ['A fazer', '/tasks?status=todo', null],
      ['Em andamento', '/tasks?status=doing', null],
      ['Concluída', '/tasks?status=done', null],
    ]);
  });

  it('marks the status of the filter, and leaves the cursor out of it', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [CONTRACT], nextCursor: null }}
        status="done"
        cursor={REPORT.id}
      />,
    );

    expect(
      filterLinks().map((link) => [
        link.getAttribute('href'),
        link.getAttribute('aria-current'),
      ]),
    ).toEqual([
      ['/tasks', null],
      ['/tasks?status=todo', null],
      ['/tasks?status=doing', null],
      ['/tasks?status=done', 'page'],
    ]);
  });

  it('tells when no task has the status of the filter', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [], nextCursor: null }}
        status="done"
      />,
    );

    expect(
      screen.getByText('Nenhuma tarefa com o status Concluída.'),
    ).toBeDefined();
    expect(screen.queryByText('Nenhuma tarefa nesta organização.')).toBeNull();
    expect(filterLinks()).toHaveLength(4);
  });

  it('tells when there is no task after the cursor, and links back', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [], nextCursor: null }}
        status="todo"
        cursor={REPORT.id}
      />,
    );

    expect(screen.getByText(/Não há mais tarefas\./)).toBeDefined();
    expect(
      screen
        .getByRole('link', { name: 'Voltar à primeira página' })
        .getAttribute('href'),
    ).toBe('/tasks?status=todo');
    expect(screen.queryByText(/Nenhuma tarefa/)).toBeNull();
  });

  it('links back to the first page of every task without a filter', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [], nextCursor: null }}
        cursor={REPORT.id}
      />,
    );

    expect(
      screen
        .getByRole('link', { name: 'Voltar à primeira página' })
        .getAttribute('href'),
    ).toBe('/tasks');
  });

  it('links to the next page when there is one', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [REPORT], nextCursor: REPORT.id }}
      />,
    );

    expect(nextPage()?.getAttribute('href')).toBe(`/tasks?cursor=${REPORT.id}`);
  });

  it('keeps the filter in the link to the next page', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [REPORT], nextCursor: REPORT.id }}
        status="todo"
      />,
    );

    expect(nextPage()?.getAttribute('href')).toBe(
      `/tasks?status=todo&cursor=${REPORT.id}`,
    );
  });

  it('has no link to the next page on the last one', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [REPORT], nextCursor: null }}
        status="todo"
      />,
    );

    expect(nextPage()).toBeNull();
  });

  it('has no alert without a notice', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [REPORT], nextCursor: null }}
      />,
    );

    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells a success as a status', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [CONTRACT], nextCursor: null }}
        notice={{ variant: 'success', text: 'Tarefa <b>x</b> excluída' }}
      />,
    );

    const notice = screen.getByRole('status');
    expect(notice.textContent).toBe('Tarefa <b>x</b> excluída');
    expect(notice.querySelector('b')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('tells an error as an alert', () => {
    render(
      <TaskListView
        organizationName="Acme"
        page={{ items: [CONTRACT], nextCursor: null }}
        notice={{ variant: 'error', text: 'A tarefa não existe mais.' }}
      />,
    );

    expect(screen.getByRole('alert').textContent).toBe(
      'A tarefa não existe mais.',
    );
    expect(screen.queryByRole('status')).toBeNull();
  });
});
