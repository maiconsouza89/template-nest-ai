import type { Session } from './cookie';
import {
  isAccessTokenDue,
  SESSION_TTL_SECONDS,
  sessionOf,
  shouldRenew,
  wasJustIssued,
} from './renewal';

const NOW = 1_800_000_000;

/** A session issued at `NOW`, with an access token that lasts `life` s. */
const session = (life = 900): Session => ({
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  issuedAt: NOW,
  accessExpiresAt: NOW + life,
  expiresAt: NOW + SESSION_TTL_SECONDS,
});

describe('sessionOf', () => {
  it('lasts the 30 days of the refresh token, from when it is issued', () => {
    const tokens = { accessToken: 'a', refreshToken: 'r', expiresIn: 900 };

    expect(sessionOf(tokens, NOW)).toEqual({
      accessToken: 'a',
      refreshToken: 'r',
      issuedAt: NOW,
      accessExpiresAt: NOW + 900,
      expiresAt: NOW + 30 * 24 * 60 * 60,
    });
  });
});

describe('isAccessTokenDue', () => {
  it.each([
    ['has expired', 901, true],
    ['expires now', 900, true],
    ['has less than 60 s left', 841, true],
    ['has 60 s left', 840, false],
    ['has more than 60 s left', 0, false],
  ])('when the token %s: %s s later, %s', (_case, elapsed, due) => {
    expect(isAccessTokenDue(session(), NOW + elapsed)).toBe(due);
  });

  it('is not due as soon as issued when the token lasts less than 60 s', () => {
    expect(isAccessTokenDue(session(10), NOW)).toBe(false);
    expect(isAccessTokenDue(session(10), NOW + 5)).toBe(false);
    expect(isAccessTokenDue(session(10), NOW + 6)).toBe(true);
  });
});

describe('wasJustIssued', () => {
  it.each([
    [0, true],
    [29, true],
    [30, false],
    [900, false],
  ])('%s s after the tokens were issued: %s', (elapsed, just) => {
    expect(wasJustIssued(session(), NOW + elapsed)).toBe(just);
  });
});

describe('shouldRenew', () => {
  it.each([
    ['a token that is due', 900, false, true],
    ['a token that is due, issued a moment ago', 6, false, true],
    ['a token within its time', 60, false, false],
    ['a refused token within its time', 60, true, true],
    ['a refused token issued a moment ago', 29, true, false],
  ])('%s: %s s later, forced %s, %s', (_case, elapsed, force, renew) => {
    const life = elapsed === 6 ? 10 : 900;

    expect(shouldRenew(session(life), NOW + elapsed, { force })).toBe(renew);
  });
});
