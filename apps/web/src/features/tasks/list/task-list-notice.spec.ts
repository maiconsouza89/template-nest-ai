import { taskListNoticeOf } from './task-list-notice';

describe('taskListNoticeOf', () => {
  it('tells the task deleted, by its title', () => {
    expect(
      taskListNoticeOf({
        notice: 'task-deleted',
        title: 'Escrever o relatório',
      }),
    ).toEqual({
      variant: 'success',
      text: 'Tarefa Escrever o relatório excluída',
    });
  });

  it('tells nothing of a deletion without the title', () => {
    expect(taskListNoticeOf({ notice: 'task-deleted' })).toBeNull();
    expect(taskListNoticeOf({ notice: 'task-deleted', title: '' })).toBeNull();
    expect(
      taskListNoticeOf({ notice: 'task-deleted', title: ['A', 'B'] }),
    ).toBeNull();
  });

  it('tells the task no longer exists', () => {
    expect(taskListNoticeOf({ notice: 'task-gone' })).toEqual({
      variant: 'error',
      text: 'A tarefa não existe mais.',
    });
  });

  it.each([[{}], [{ notice: 'other' }], [{ notice: ['task-gone', 'x'] }]])(
    'tells nothing without a notice it knows: %o',
    (query) => {
      expect(taskListNoticeOf(query)).toBeNull();
    },
  );
});
