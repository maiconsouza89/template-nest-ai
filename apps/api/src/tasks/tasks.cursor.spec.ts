import { decodeTaskCursor, encodeTaskCursor } from './tasks.cursor.js';

const ID = '0198c0de-0000-7000-8000-000000000002';
const DUE_AT = new Date('2027-01-10T02:59:00.000Z');
const base64 = (json: unknown) =>
  Buffer.from(JSON.stringify(json)).toString('base64url');

describe('the task cursor', () => {
  it.each(['newest', 'oldest'] as const)(
    'gives back the id of a %s cursor',
    (sort) => {
      const cursor = encodeTaskCursor(sort, { id: ID, dueAt: DUE_AT });

      expect(decodeTaskCursor(cursor)).toEqual({ sort, id: ID });
    },
  );

  it('gives back the id and the due date of a due cursor', () => {
    const cursor = encodeTaskCursor('due', { id: ID, dueAt: DUE_AT });

    expect(decodeTaskCursor(cursor)).toEqual({
      sort: 'due',
      id: ID,
      dueAt: DUE_AT,
    });
  });

  it('keeps a due date past the year 9999', () => {
    const dueAt = new Date('9999-12-31T23:59:00-05:00');
    const cursor = encodeTaskCursor('due', { id: ID, dueAt });

    expect(decodeTaskCursor(cursor)).toEqual({ sort: 'due', id: ID, dueAt });
  });

  it('keeps a due date that is not there', () => {
    const cursor = encodeTaskCursor('due', { id: ID, dueAt: null });

    expect(decodeTaskCursor(cursor)).toEqual({
      sort: 'due',
      id: ID,
      dueAt: null,
    });
  });

  it('is text a URL carries as it is', () => {
    expect(encodeTaskCursor('due', { id: ID, dueAt: DUE_AT })).toMatch(
      /^[A-Za-z0-9_-]+$/,
    );
  });

  it.each([
    ['what is not base64 JSON', '!!!'],
    ['a UUID, the cursor of before', ID],
    ['JSON without an id', base64({ s: 'newest' })],
    ['an id that is not a UUID', base64({ s: 'newest', id: 'abc' })],
    ['an unknown order', base64({ s: 'title', id: ID })],
    ['a due cursor without its date', base64({ s: 'due', id: ID })],
    ['a due date that is not one', base64({ s: 'due', id: ID, v: 'soon' })],
  ])('refuses %s', (_case, text) => {
    expect(decodeTaskCursor(text)).toBeUndefined();
  });
});
