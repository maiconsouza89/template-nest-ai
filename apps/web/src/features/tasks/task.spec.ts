import {
  TASK_STATUSES,
  formatDate,
  formatDateTime,
  formatDue,
  isOverdue,
  statusLabel,
  taskPath,
} from './task';

describe('statusLabel', () => {
  it.each([
    ['todo', 'A fazer'],
    ['doing', 'Em andamento'],
    ['done', 'Concluída'],
  ] as const)('names the status %s %s', (status, label) => {
    expect(statusLabel(status)).toBe(label);
  });
});

describe('TASK_STATUSES', () => {
  it('lists every status, in the order of the work', () => {
    expect(TASK_STATUSES).toEqual(['todo', 'doing', 'done']);
  });
});

describe('formatDateTime', () => {
  it('shows the date and the time in Brazil', () => {
    expect(formatDateTime('2026-12-24T12:00:00.000Z')).toBe('24/12/2026 09:00');
  });

  it('shows the day in Brazil of a time after midnight in UTC', () => {
    expect(formatDateTime('2026-01-01T02:30:00.000Z')).toBe('31/12/2025 23:30');
  });

  it('shows midnight as 00', () => {
    expect(formatDateTime('2026-12-24T03:05:00.000Z')).toBe('24/12/2026 00:05');
  });
});

describe('taskPath', () => {
  it('is the page of the task', () => {
    expect(taskPath('0198c0de-0000-7000-8000-0000000000b1')).toBe(
      '/tasks/0198c0de-0000-7000-8000-0000000000b1',
    );
  });

  it('encodes an id that is not a plain word', () => {
    expect(taskPath('a/b?c')).toBe('/tasks/a%2Fb%3Fc');
  });
});

describe('formatDate', () => {
  it('shows the date of an instant, as it is in Brasília', () => {
    expect(formatDate('2026-12-02T12:00:00.000Z')).toBe('02/12/2026');
  });

  it('shows the day before at 23:00 of it in Brasília', () => {
    expect(formatDate('2026-12-02T02:00:00.000Z')).toBe('01/12/2026');
  });
});

describe('formatDue', () => {
  it('shows only the date of a due date at 23:59 in Brasília', () => {
    expect(formatDue('2026-12-25T02:59:00.000Z')).toBe('24/12/2026');
  });

  it('shows the date and the time of any other due date', () => {
    expect(formatDue('2026-12-24T12:00:00.000Z')).toBe('24/12/2026 09:00');
    expect(formatDue('2026-12-25T02:58:00.000Z')).toBe('24/12/2026 23:58');
    expect(formatDue('2026-12-25T03:00:00.000Z')).toBe('25/12/2026 00:00');
  });
});

describe('isOverdue', () => {
  const NOW = new Date('2026-12-20T12:00:00Z');

  it('is overdue when the due date passed and the task is not done', () => {
    expect(
      isOverdue({ dueAt: '2026-12-19T02:59:00.000Z', status: 'todo' }, NOW),
    ).toBe(true);
    expect(
      isOverdue({ dueAt: '2026-12-19T02:59:00.000Z', status: 'doing' }, NOW),
    ).toBe(true);
  });

  it('is not overdue when the task is done', () => {
    expect(
      isOverdue({ dueAt: '2026-12-19T02:59:00.000Z', status: 'done' }, NOW),
    ).toBe(false);
  });

  it('is not overdue without a due date', () => {
    expect(isOverdue({ dueAt: null, status: 'todo' }, new Date())).toBe(false);
  });

  it('is not overdue at the instant of the due date, nor before it', () => {
    expect(isOverdue({ dueAt: NOW.toISOString(), status: 'todo' }, NOW)).toBe(
      false,
    );
    expect(
      isOverdue({ dueAt: '2026-12-21T02:59:00.000Z', status: 'todo' }, NOW),
    ).toBe(false);
  });
});
