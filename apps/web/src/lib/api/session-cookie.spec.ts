import {
  apiSessionCookie,
  isSessionToken,
  sessionOfSetCookie,
} from './session-cookie';

// The shape of a token of the API: 32 bytes in base64url.
const TOKEN = 'ZDAJLsyVBFLs9NJBYeKgqcyue0x1bC64z1gvvKVKvFo';
const API_SET_COOKIE = `__Host-sid=${TOKEN}; Max-Age=604800; Path=/; HttpOnly; Secure; SameSite=Lax`;

describe('isSessionToken', () => {
  it('takes a token as the API issues it', () => {
    expect(isSessionToken(TOKEN)).toBe(true);
  });

  it.each([
    ['empty', ''],
    ['with a character of another alphabet', `${TOKEN}=`],
    ['with a separator of cookies', `${TOKEN};`],
    ['with a space', `${TOKEN} x`],
    ['longer than any token', 'a'.repeat(513)],
  ])('refuses one %s', (_case, value) => {
    expect(isSessionToken(value)).toBe(false);
  });
});

describe('apiSessionCookie', () => {
  it('is the cookie the API reads the session from', () => {
    expect(apiSessionCookie(TOKEN)).toBe(`__Host-sid=${TOKEN}`);
  });
});

describe('sessionOfSetCookie', () => {
  it('reads the token and the lifetime of the session the API set', () => {
    expect(sessionOfSetCookie([API_SET_COOKIE])).toEqual({
      token: TOKEN,
      maxAge: 604800,
    });
  });

  it('finds it among other cookies, whatever the case of Max-Age', () => {
    expect(
      sessionOfSetCookie([
        'other=1; Path=/',
        `__Host-sid=${TOKEN}; max-age=60; Path=/`,
      ]),
    ).toEqual({ token: TOKEN, maxAge: 60 });
  });

  it.each([
    ['no line', []],
    ['only other cookies', ['other=1; Max-Age=60']],
    ['a cookie that clears the session', ['__Host-sid=; Max-Age=0; Path=/']],
    ['a value that is not a token', ['__Host-sid=not a token; Max-Age=60']],
    ['no lifetime', [`__Host-sid=${TOKEN}; Path=/`]],
  ])('is null with %s', (_case, lines) => {
    expect(sessionOfSetCookie(lines)).toBeNull();
  });
});
