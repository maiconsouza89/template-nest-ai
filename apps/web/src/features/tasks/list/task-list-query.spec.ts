import { taskListPath, taskListQueryOf } from './task-list-query';

const CURSOR = '0198c0de-0000-7000-8000-0000000000b1';
const OTHER = '0198c0de-0000-7000-8000-0000000000b2';

describe('taskListQueryOf', () => {
  it('is every task, the newest first, on the first page, without a query', () => {
    expect(taskListQueryOf({ notice: 'deleted' })).toEqual({
      sort: 'newest',
    });
  });

  it.each(['todo', 'doing', 'done'] as const)(
    'keeps the status %s',
    (status) => {
      expect(taskListQueryOf({ status })).toMatchObject({ status });
    },
  );

  it('drops a status that does not exist, empty or many times', () => {
    for (const status of ['xyz', 'DOING', '', ['todo', 'done'], ['todo']]) {
      expect(taskListQueryOf({ status }).status).toBeUndefined();
    }
  });

  it('keeps the search, without the spaces of the ends', () => {
    expect(taskListQueryOf({ q: '  relat ' }).q).toBe('relat');
    expect(taskListQueryOf({ q: 'Escrever o relatório' }).q).toBe(
      'Escrever o relatório',
    );
  });

  it('drops a search that is blank, or comes many times', () => {
    expect(taskListQueryOf({ q: '' }).q).toBeUndefined();
    expect(taskListQueryOf({ q: '   ' }).q).toBeUndefined();
    expect(taskListQueryOf({ q: ['relat', 'contas'] }).q).toBeUndefined();
  });

  it('cuts a search to the 200 characters the API takes', () => {
    expect(taskListQueryOf({ q: 'a'.repeat(200) }).q).toBe('a'.repeat(200));
    expect(taskListQueryOf({ q: `${'a'.repeat(200)}b` }).q).toBe(
      'a'.repeat(200),
    );
  });

  it.each(['newest', 'oldest', 'due'] as const)(
    'keeps the order %s',
    (sort) => {
      expect(taskListQueryOf({ sort }).sort).toBe(sort);
    },
  );

  it('is the newest first with an order missing, unknown or many times', () => {
    for (const sort of [undefined, 'title', '', 'DUE', ['due', 'oldest']]) {
      expect(taskListQueryOf({ sort }).sort).toBe('newest');
    }
  });

  it('keeps the cursor, and drops one empty or many times', () => {
    expect(taskListQueryOf({ cursor: CURSOR }).cursor).toBe(CURSOR);
    expect(taskListQueryOf({ cursor: '' }).cursor).toBeUndefined();
    expect(taskListQueryOf({ cursor: [CURSOR, OTHER] }).cursor).toBeUndefined();
  });

  it('reads every part together', () => {
    expect(
      taskListQueryOf({
        status: 'todo',
        q: 'relat',
        sort: 'due',
        cursor: CURSOR,
      }),
    ).toEqual({ status: 'todo', q: 'relat', sort: 'due', cursor: CURSOR });
  });
});

describe('taskListPath', () => {
  it('is the list without a query', () => {
    expect(taskListPath()).toBe('/tasks');
    expect(taskListPath({})).toBe('/tasks');
  });

  it('takes the status, the search and the order, in this order', () => {
    expect(taskListPath({ status: 'todo', q: 'relat', sort: 'due' })).toBe(
      '/tasks?status=todo&q=relat&sort=due',
    );
    expect(taskListPath({ sort: 'due', q: 'relat' })).toBe(
      '/tasks?q=relat&sort=due',
    );
  });

  it('leaves the default order out', () => {
    expect(taskListPath({ sort: 'newest' })).toBe('/tasks');
    expect(taskListPath({ status: 'doing', sort: 'newest' })).toBe(
      '/tasks?status=doing',
    );
  });

  it('takes the cursor, last', () => {
    expect(
      taskListPath({ cursor: CURSOR, sort: 'oldest', status: 'todo' }),
    ).toBe(`/tasks?status=todo&sort=oldest&cursor=${CURSOR}`);
  });

  it('encodes what came from the URL', () => {
    expect(taskListPath({ q: 'a&status=done', cursor: 'b c' })).toBe(
      '/tasks?q=a%26status%3Ddone&cursor=b+c',
    );
  });
});
