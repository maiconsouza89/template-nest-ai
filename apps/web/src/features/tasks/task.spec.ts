import { TASK_STATUSES, formatDateTime, statusLabel, taskPath } from './task';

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
