import { render, screen } from '@testing-library/react';
import type { Task } from '../task';
import { TaskListView } from './task-list-view';

const task = (id: string, fields: Partial<Task>): Task => ({
  id,
  title: 'Tarefa',
  description: null,
  status: 'todo',
  dueAt: null,
  createdBy: '0198c0de-0000-7000-8000-000000000001',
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
});
