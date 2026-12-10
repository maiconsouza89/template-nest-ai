import { taskListPath, taskListQueryOf } from './task-list-query';

const CURSOR = '0198c0de-0000-7000-8000-0000000000b1';
const OTHER = '0198c0de-0000-7000-8000-0000000000b2';

describe('taskListQueryOf', () => {
  it('is empty without a status and a cursor', () => {
    expect(taskListQueryOf({ notice: 'deleted' })).toEqual({});
  });

  it.each(['todo', 'doing', 'done'] as const)(
    'keeps the status %s',
    (status) => {
      expect(taskListQueryOf({ status })).toEqual({ status });
    },
  );

  it('drops a status that does not exist, or empty', () => {
    expect(taskListQueryOf({ status: 'xyz' })).toEqual({});
    expect(taskListQueryOf({ status: 'DOING' })).toEqual({});
    expect(taskListQueryOf({ status: '' })).toEqual({});
  });

  it('drops a status that comes many times', () => {
    expect(taskListQueryOf({ status: ['todo', 'done'] })).toEqual({});
    expect(taskListQueryOf({ status: ['todo'] })).toEqual({});
  });

  it('keeps the cursor, with the status or without it', () => {
    expect(taskListQueryOf({ cursor: CURSOR })).toEqual({ cursor: CURSOR });
    expect(taskListQueryOf({ status: 'todo', cursor: CURSOR })).toEqual({
      status: 'todo',
      cursor: CURSOR,
    });
  });

  it('drops a cursor that comes many times, or empty', () => {
    expect(taskListQueryOf({ cursor: [CURSOR, OTHER] })).toEqual({});
    expect(taskListQueryOf({ status: 'doing', cursor: '' })).toEqual({
      status: 'doing',
    });
  });
});

describe('taskListPath', () => {
  it('is the list without a status and a cursor', () => {
    expect(taskListPath()).toBe('/tasks');
    expect(taskListPath({})).toBe('/tasks');
  });

  it('takes the status', () => {
    expect(taskListPath({ status: 'doing' })).toBe('/tasks?status=doing');
  });

  it('takes the cursor, after the status', () => {
    expect(taskListPath({ cursor: CURSOR, status: 'todo' })).toBe(
      `/tasks?status=todo&cursor=${CURSOR}`,
    );
    expect(taskListPath({ cursor: CURSOR })).toBe(`/tasks?cursor=${CURSOR}`);
  });

  it('encodes a cursor that came from the URL', () => {
    expect(taskListPath({ cursor: 'a&status=done' })).toBe(
      '/tasks?cursor=a%26status%3Ddone',
    );
  });
});
