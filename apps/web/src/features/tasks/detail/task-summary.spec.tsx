import { render, screen } from '@testing-library/react';
import type { Task } from '../task';
import { TaskSummaryView } from './task-summary';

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

// The task of CA-21: due at 09:00 of 24/12/2026, in Brasília.
const TASK: Task = {
  id: '0198c0de-0000-7000-8000-0000000000b1',
  title: 'Escrever o relatório',
  description: 'Até sexta',
  status: 'doing',
  dueAt: '2026-12-24T12:00:00.000Z',
  author: ANA,
  assignee: BIA,
  createdAt: '2026-12-18T13:30:00.000Z',
  updatedAt: '2026-12-18T13:30:00.000Z',
};

const BEFORE_DUE = new Date('2026-12-20T12:00:00.000Z');
const AFTER_DUE = new Date('2026-12-25T12:00:00.000Z');

/** What the summary shows for the term `term`. */
const valueOf = (term: string) =>
  screen.getByText(term, { selector: 'dt' }).nextElementSibling?.textContent;

describe('TaskSummaryView', () => {
  it('CA-21: shows every field of the task, with no field of a form', () => {
    const { container } = render(
      <TaskSummaryView task={TASK} now={BEFORE_DUE} />,
    );

    expect(valueOf('Status')).toBe('Em andamento');
    expect(valueOf('Responsável')).toBe('BISem nome bia@example.com');
    expect(valueOf('Prazo')).toBe('24/12/2026 09:00');
    expect(valueOf('Autor')).toBe('ASAna Souza ana@example.com');
    expect(valueOf('Criada em')).toBe('18/12/2026 10:30');
    expect(valueOf('Descrição')).toBe('Até sexta');
    expect(
      container.querySelector('input, textarea, select, button'),
    ).toBeNull();
  });

  it('shows what the task does not have', () => {
    render(
      <TaskSummaryView
        task={{ ...TASK, assignee: null, dueAt: null, description: null }}
        now={BEFORE_DUE}
      />,
    );

    expect(valueOf('Responsável')).toBe('Sem responsável');
    expect(valueOf('Prazo')).toBe('—');
    expect(valueOf('Descrição')).toBe('—');
  });

  it('tells the author whose account was deleted', () => {
    render(
      <TaskSummaryView task={{ ...TASK, author: null }} now={BEFORE_DUE} />,
    );

    expect(valueOf('Autor')).toBe('Conta excluída');
  });

  it('marks the due date that passed', () => {
    render(<TaskSummaryView task={TASK} now={AFTER_DUE} />);

    expect(valueOf('Prazo')).toBe('24/12/2026 09:00 Vencido');
  });

  it('does not mark the due date of a task done', () => {
    render(
      <TaskSummaryView task={{ ...TASK, status: 'done' }} now={AFTER_DUE} />,
    );

    expect(valueOf('Prazo')).toBe('24/12/2026 09:00');
  });

  it('keeps the line breaks of the description', () => {
    render(
      <TaskSummaryView
        task={{ ...TASK, description: 'Um\nDois' }}
        now={BEFORE_DUE}
      />,
    );

    expect(valueOf('Descrição')).toBe('Um\nDois');
  });
});
