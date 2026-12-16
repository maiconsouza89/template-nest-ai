import { decodeMemberCursor, encodeMemberCursor } from './member-cursor.js';

const USER_ID = '0198c0de-0000-7000-8000-000000000002';
// With the microseconds the database keeps, past what a `Date` holds.
const JOINED_AT = '2026-12-02T12:00:00.123456Z';
const base64 = (json: unknown) =>
  Buffer.from(JSON.stringify(json)).toString('base64url');

describe('the member cursor', () => {
  it('gives back the instant of joining, to the microsecond, and the user id', () => {
    const cursor = encodeMemberCursor({
      joinedAt: JOINED_AT,
      userId: USER_ID,
    });

    expect(decodeMemberCursor(cursor)).toEqual({
      joinedAt: JOINED_AT,
      userId: USER_ID,
    });
  });

  it('is text a URL carries as it is', () => {
    expect(
      encodeMemberCursor({ joinedAt: JOINED_AT, userId: USER_ID }),
    ).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it.each([
    ['what is not base64 JSON', '!!!'],
    ['a UUID, the cursor of before', USER_ID],
    ['JSON without an id', base64({ v: JOINED_AT })],
    ['an id that is not a UUID', base64({ v: JOINED_AT, id: 'abc' })],
    ['JSON without an instant', base64({ id: USER_ID })],
    ['an instant that is not one', base64({ v: 'yesterday', id: USER_ID })],
    ['a date without its time', base64({ v: '2026-12-02', id: USER_ID })],
  ])('refuses %s', (_case, text) => {
    expect(decodeMemberCursor(text)).toBeUndefined();
  });
});
