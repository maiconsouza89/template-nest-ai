import { isEditing, taskEditPath } from './task-page';

describe('taskEditPath', () => {
  it('is the page of the task with its form', () => {
    expect(taskEditPath('0198c0de-0000-7000-8000-0000000000b1')).toBe(
      '/tasks/0198c0de-0000-7000-8000-0000000000b1?edit=1',
    );
  });

  it('encodes the id', () => {
    expect(taskEditPath('a/b')).toBe('/tasks/a%2Fb?edit=1');
  });
});

describe('isEditing', () => {
  it('asks for the form with edit=1', () => {
    expect(isEditing({ edit: '1' })).toBe(true);
  });

  it.each([[{}], [{ edit: '0' }], [{ edit: 'true' }], [{ edit: ['1', '1'] }]])(
    'shows the task to read otherwise: %o',
    (query) => {
      expect(isEditing(query)).toBe(false);
    },
  );
});
