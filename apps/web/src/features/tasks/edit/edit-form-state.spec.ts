import type { Task } from '../task';
import { valuesOf } from './edit-form-state';

const TASK: Task = {
  id: '0198c0de-0000-7000-8000-0000000000b1',
  title: 'Escrever o relatório',
  description: null,
  status: 'todo',
  dueAt: null,
  author: null,
  assignee: null,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

describe('valuesOf', () => {
  it('leaves empty what the task does not have', () => {
    expect(valuesOf(TASK)).toEqual({
      title: 'Escrever o relatório',
      description: '',
      status: 'todo',
      assigneeId: '',
      dueDate: '',
      dueTime: '',
    });
  });

  it('gives the day and the time of Brasília of the due date', () => {
    expect(
      valuesOf({ ...TASK, dueAt: '2026-12-24T12:00:00.000Z' }),
    ).toMatchObject({ dueDate: '2026-12-24', dueTime: '09:00' });
  });

  it('leaves the time empty for a due date at 23:59 of Brasília', () => {
    expect(
      valuesOf({ ...TASK, dueAt: '2026-12-25T02:59:00.000Z' }),
    ).toMatchObject({ dueDate: '2026-12-24', dueTime: '' });
  });

  it('gives the assignee by the id of the account', () => {
    expect(
      valuesOf({
        ...TASK,
        description: 'Até sexta',
        assignee: {
          id: 'bia-id',
          email: 'bia@example.com',
          name: null,
          photoUrl: null,
        },
      }),
    ).toMatchObject({ description: 'Até sexta', assigneeId: 'bia-id' });
  });
});
