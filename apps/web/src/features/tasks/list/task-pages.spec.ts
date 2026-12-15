import type { Task } from '../task';
import { appendPage, shownTasksOf } from './task-pages';

const task = (id: string): Task => ({
  id,
  title: `Tarefa ${id}`,
  description: null,
  status: 'todo',
  dueAt: null,
  author: null,
  assignee: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
});

const FIRST = new Date('2026-12-20T12:00:00.000Z');
const LATER = new Date('2026-12-20T12:05:00.000Z');

describe('appendPage', () => {
  it('puts the tasks of the page below the ones in sight, with the instant of each reading', () => {
    const shown = shownTasksOf({ items: [task('a'), task('b')], now: FIRST });

    expect(appendPage(shown, { items: [task('c')], now: LATER })).toEqual([
      { task: task('a'), now: FIRST },
      { task: task('b'), now: FIRST },
      { task: task('c'), now: LATER },
    ]);
  });

  it('leaves out a task already in sight', () => {
    const shown = shownTasksOf({ items: [task('a'), task('b')], now: FIRST });

    expect(
      appendPage(shown, { items: [task('b'), task('c')], now: LATER }).map(
        ({ task: { id }, now }) => [id, now],
      ),
    ).toEqual([
      ['a', FIRST],
      ['b', FIRST],
      ['c', LATER],
    ]);
  });

  it('keeps the tasks in sight with an empty page', () => {
    const shown = shownTasksOf({ items: [task('a')], now: FIRST });

    expect(appendPage(shown, { items: [], now: LATER })).toEqual(shown);
  });
});
