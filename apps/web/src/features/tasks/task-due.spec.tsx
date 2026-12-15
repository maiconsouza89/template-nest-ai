import { render } from '@testing-library/react';
import type { TaskStatus } from './task';
import { TaskDue } from './task-due';

// 19/12/2026 at 23:59 in Brasília: the due date without a time.
const DUE = '2026-12-20T02:59:00.000Z';
const NEXT_DAY = new Date('2026-12-20T12:00:00.000Z');

const renderDue = (status: TaskStatus, dueAt: string | null, now: Date) =>
  render(<TaskDue task={{ status, dueAt }} now={now} />).container;

describe('TaskDue', () => {
  it('shows a due date still to come, without "Vencido"', () => {
    const due = renderDue('todo', DUE, new Date('2026-12-19T12:00:00.000Z'));

    expect(due.textContent).toBe('19/12/2026');
    expect(due.querySelector('time')?.getAttribute('dateTime')).toBe(DUE);
    expect(due.querySelector('.text-destructive')).toBeNull();
  });

  it.each(['todo', 'doing'] as const)(
    'shows a past due date of a task %s in red, with "Vencido"',
    (status) => {
      const due = renderDue(status, DUE, NEXT_DAY);

      expect(due.textContent).toBe('19/12/2026 Vencido');
      expect(due.querySelector('time')?.textContent).toBe('19/12/2026');
      expect(due.querySelector('.text-destructive')?.textContent).toBe(
        '19/12/2026 Vencido',
      );
    },
  );

  it('shows a past due date of a done task without "Vencido"', () => {
    const due = renderDue('done', DUE, NEXT_DAY);

    expect(due.textContent).toBe('19/12/2026');
    expect(due.querySelector('.text-destructive')).toBeNull();
  });

  it('is not overdue at the very instant of the due date', () => {
    expect(renderDue('todo', DUE, new Date(DUE)).textContent).toBe(
      '19/12/2026',
    );
  });

  it('shows a dash without a due date', () => {
    const due = renderDue('todo', null, NEXT_DAY);

    expect(due.textContent).toBe('—');
    expect(due.querySelector('time')).toBeNull();
  });
});
