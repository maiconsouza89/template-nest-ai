import { toTaskResponse } from './tasks.mapper.js';
import type { Task } from './tasks.table.js';

describe('toTaskResponse', () => {
  it('lists the public fields and nothing else', () => {
    const row: Task = {
      id: '0198c0de-0000-7000-8000-000000000001',
      ownerId: '0198c0de-0000-7000-8000-000000000000',
      title: 'Write the report',
      description: 'With the numbers of the quarter.',
      status: 'doing',
      dueAt: new Date('2026-02-01T00:00:00Z'),
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-02T00:00:00Z'),
    };
    const { ownerId: _ownerId, ...expected } = row;

    expect(toTaskResponse(row)).toEqual(expected);
  });

  it('keeps an empty description and due date as null', () => {
    const row: Task = {
      id: '0198c0de-0000-7000-8000-000000000001',
      ownerId: '0198c0de-0000-7000-8000-000000000000',
      title: 'Write the report',
      description: null,
      status: 'todo',
      dueAt: null,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      updatedAt: new Date('2026-01-01T00:00:00Z'),
    };

    expect(toTaskResponse(row)).toMatchObject({
      description: null,
      dueAt: null,
    });
  });
});
