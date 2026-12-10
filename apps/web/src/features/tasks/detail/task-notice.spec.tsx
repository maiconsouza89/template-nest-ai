import { noticeOf } from './task-notice';

describe('noticeOf', () => {
  it.each([[{}], [{ notice: 'other' }], [{ notice: 'constructor' }]])(
    'tells nothing without a notice it knows: %o',
    (query) => {
      expect(noticeOf(query)).toBeNull();
    },
  );

  it('tells nothing of a notice that comes many times', () => {
    expect(noticeOf({ notice: ['a', 'b'] })).toBeNull();
  });

  it('tells the task of the title was created', () => {
    expect(
      noticeOf({ notice: 'task-created', title: 'Escrever o relatório' }),
    ).toBe('Tarefa Escrever o relatório criada');
  });

  it('tells nothing of a creation without the title', () => {
    expect(noticeOf({ notice: 'task-created' })).toBeNull();
  });
});
