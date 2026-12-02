import {
  createTaskSchema,
  listTasksQuerySchema,
  updateTaskSchema,
} from './tasks.schemas.js';

describe('createTaskSchema', () => {
  it('accepts a title alone, with the status todo', () => {
    expect(createTaskSchema.parse({ title: '  Write the report ' })).toEqual({
      title: 'Write the report',
      status: 'todo',
    });
  });

  it('turns dueAt into a date and drops unknown keys', () => {
    expect(
      createTaskSchema.parse({
        title: 'Write the report',
        description: 'With the numbers.',
        status: 'doing',
        dueAt: '2026-02-01T09:00:00-03:00',
        ownerId: '0198c0de-0000-7000-8000-000000000000',
      }),
    ).toEqual({
      title: 'Write the report',
      description: 'With the numbers.',
      status: 'doing',
      dueAt: new Date('2026-02-01T12:00:00Z'),
    });
  });

  it.each([
    ['a missing title', {}],
    ['a blank title', { title: '   ' }],
    ['a title over 200 characters', { title: 'a'.repeat(201) }],
    [
      'a description over 2000 characters',
      { title: 'a', description: 'a'.repeat(2001) },
    ],
    ['an unknown status', { title: 'a', status: 'archived' }],
    ['a date without a time', { title: 'a', dueAt: '2026-02-01' }],
    ['a time without a zone', { title: 'a', dueAt: '2026-02-01T09:00:00' }],
    ['a null description', { title: 'a', description: null }],
    ['a NUL character in the title', { title: 'a\u0000b' }],
    [
      'a NUL character in the description',
      { title: 'a', description: 'a\u0000b' },
    ],
  ])('refuses %s', (_case, input) => {
    expect(createTaskSchema.safeParse(input).success).toBe(false);
  });

  it('accepts the longest title and description', () => {
    const input = { title: 'a'.repeat(200), description: 'a'.repeat(2000) };

    expect(createTaskSchema.safeParse(input).success).toBe(true);
  });
});

describe('updateTaskSchema', () => {
  it('accepts any subset of the fields, without defaults', () => {
    expect(updateTaskSchema.parse({ status: 'done' })).toEqual({
      status: 'done',
    });
    expect(
      updateTaskSchema.parse({ title: ' New ', dueAt: '2026-02-01T12:00:00Z' }),
    ).toEqual({ title: 'New', dueAt: new Date('2026-02-01T12:00:00Z') });
  });

  it.each(['title', 'description', 'status', 'dueAt'])(
    'refuses %s: null',
    (field) => {
      const result = updateTaskSchema.safeParse({ [field]: null });

      expect(result.success).toBe(false);
      expect(result.error!.issues[0].path).toEqual([field]);
    },
  );

  it('refuses a change with no known field', () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
    expect(updateTaskSchema.safeParse({ ownerId: 'x' }).success).toBe(false);
  });
});

describe('listTasksQuerySchema', () => {
  it('adds the status filter to the page query', () => {
    expect(listTasksQuerySchema.parse({})).toEqual({ limit: 20 });
    expect(listTasksQuerySchema.parse({ status: 'done', limit: '5' })).toEqual({
      status: 'done',
      limit: 5,
    });
  });

  it('refuses an unknown status', () => {
    expect(listTasksQuerySchema.safeParse({ status: 'late' }).success).toBe(
      false,
    );
  });
});
