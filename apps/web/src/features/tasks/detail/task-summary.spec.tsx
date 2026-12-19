import { render, screen } from '@testing-library/react';
import type { Task } from '../task';
import { TaskSummaryView } from './task-summary';

const BRUNO = {
  id: '0198c0de-0000-7000-8000-000000000002',
  email: 'bruno@example.com',
  name: 'Bruno Lima',
  photoUrl: null,
};
const BIA = {
  id: '0198c0de-0000-7000-8000-000000000003',
  email: 'bia@example.com',
  name: null,
  photoUrl: null,
};

// The task of CA-15: created by Bruno Lima at 09:15 of 2/12/2026 and due at
// 10:00 of 12/12/2026, in Brasília.
const TASK: Task = {
  id: '0198c0de-0000-7000-8000-0000000000b1',
  title: 'Revisar contrato do fornecedor de logística',
  description:
    'Conferir as cláusulas de prazo, multa por atraso e reajuste antes da renovação.',
  status: 'doing',
  dueAt: '2026-12-12T13:00:00.000Z',
  author: BRUNO,
  assignee: BIA,
  createdAt: '2026-12-02T12:15:00.000Z',
  updatedAt: '2026-12-02T12:15:00.000Z',
};

const BEFORE_DUE = new Date('2026-12-10T12:00:00.000Z');
const AFTER_DUE = new Date('2026-12-13T12:00:00.000Z');

/** What the panel of properties shows for the term `term`. */
const valueOf = (term: string) =>
  screen.getByText(term, { selector: 'dt' }).nextElementSibling?.textContent;

/** The description of the task, or what takes its place. */
const description = (container: HTMLElement) =>
  container.querySelector('[data-slot="task-description"]')?.textContent;

/** The line of who created the task and when. */
const createdBy = () => screen.getByText(/^Criada por /).textContent;

describe('TaskSummaryView', () => {
  it('CA-15: shows the title, who created it, the description and the properties, with no field of a form', () => {
    const { container } = render(
      <TaskSummaryView task={TASK} now={BEFORE_DUE} />,
    );

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Revisar contrato do fornecedor de logística',
    );
    expect(createdBy()).toBe('Criada por Bruno Lima em 02/12/2026');
    expect(description(container)).toBe(TASK.description);
    expect(
      [...container.querySelectorAll('[data-slot="task-properties"] dt')].map(
        (term) => term.textContent,
      ),
    ).toEqual(['Status', 'Responsável', 'Prazo', 'Autor', 'Criada em']);
    expect(valueOf('Status')).toBe('Em andamento');
    expect(valueOf('Responsável')).toBe('BISem nome bia@example.com');
    expect(valueOf('Prazo')).toBe('12/12/2026 10:00');
    expect(valueOf('Autor')).toBe('BLBruno Lima bruno@example.com');
    expect(valueOf('Criada em')).toBe('02/12/2026 09:15');
    expect(
      container.querySelector('input, textarea, select, button'),
    ).toBeNull();
  });

  it('CA-16: tells the task has no description', () => {
    const { container } = render(
      <TaskSummaryView
        task={{ ...TASK, description: null }}
        now={BEFORE_DUE}
      />,
    );

    expect(description(container)).toBe('Sem descrição');
  });

  it('shows what the task does not have', () => {
    render(
      <TaskSummaryView
        task={{ ...TASK, assignee: null, dueAt: null }}
        now={BEFORE_DUE}
      />,
    );

    expect(valueOf('Responsável')).toBe('Sem responsável');
    expect(valueOf('Prazo')).toBe('—');
  });

  it('tells the author whose account was deleted', () => {
    render(
      <TaskSummaryView task={{ ...TASK, author: null }} now={BEFORE_DUE} />,
    );

    expect(createdBy()).toBe('Criada por uma conta excluída em 02/12/2026');
    expect(valueOf('Autor')).toBe('Conta excluída');
  });

  it('tells the author without a name', () => {
    render(
      <TaskSummaryView task={{ ...TASK, author: BIA }} now={BEFORE_DUE} />,
    );

    expect(createdBy()).toBe('Criada por uma conta sem nome em 02/12/2026');
  });

  it('marks the due date that passed', () => {
    render(<TaskSummaryView task={TASK} now={AFTER_DUE} />);

    expect(valueOf('Prazo')).toBe('12/12/2026 10:00 Vencido');
  });

  it('does not mark the due date of a task done', () => {
    render(
      <TaskSummaryView task={{ ...TASK, status: 'done' }} now={AFTER_DUE} />,
    );

    expect(valueOf('Prazo')).toBe('12/12/2026 10:00');
  });

  it('keeps the line breaks of the description', () => {
    const { container } = render(
      <TaskSummaryView
        task={{ ...TASK, description: 'Um\nDois' }}
        now={BEFORE_DUE}
      />,
    );

    expect(description(container)).toBe('Um\nDois');
  });
});
