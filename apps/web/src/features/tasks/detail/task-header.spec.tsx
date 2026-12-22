import { render, screen } from '@testing-library/react';
import type { Task } from '../task';
import { TaskHeader } from './task-header';

const task = (title: string): Task => ({
  id: '0198c0de-0000-7000-8000-0000000000b1',
  title,
  description: null,
  status: 'todo',
  dueAt: null,
  author: null,
  assignee: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-02T12:00:00.000Z',
});

describe('TaskHeader', () => {
  it('shows the title of the task as the title of the page', () => {
    render(<TaskHeader task={task('Escrever o relatório')} />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Escrever o relatório',
    );
  });

  it('shows a title with markup as text', () => {
    render(<TaskHeader task={task('<b>Relatório</b>')} />);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('<b>Relatório</b>');
    expect(heading.querySelector('b')).toBeNull();
  });

  it('has no way back to the list: the bar of the page has it', () => {
    render(<TaskHeader task={task('Escrever o relatório')} />);

    expect(
      screen.queryByRole('link', { name: 'Voltar às tarefas' }),
    ).toBeNull();
  });

  it('does not tell when the task was created: its summary does', () => {
    render(<TaskHeader task={task('Escrever o relatório')} />);

    expect(screen.queryByText(/Criada em/)).toBeNull();
  });
});
