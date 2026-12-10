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
});
