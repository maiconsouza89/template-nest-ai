import { EncryptJWT } from 'jose';
import { type Session, sealSession, unsealSession } from './cookie';
import { nowInSeconds as now } from './renewal';

const SECRET = Buffer.alloc(32, 1).toString('base64');
const OTHER_SECRET = Buffer.alloc(32, 2).toString('base64');

const session = (expiresAt: number): Session => ({
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
  issuedAt: now() - 60,
  accessExpiresAt: expiresAt,
  expiresAt,
});

describe('the session cookie', () => {
  it('comes back as it went in', async () => {
    const original = session(now() + 900);

    const value = await sealSession(original, SECRET);

    expect(await unsealSession(value, SECRET)).toEqual(original);
  });

  it('does not show the tokens in its value', async () => {
    const value = await sealSession(session(now() + 900), SECRET);

    // A JWE in the compact form: five parts, the key one empty with `dir`.
    expect(value.split('.')).toHaveLength(5);
    expect(Buffer.from(value, 'base64url').toString()).not.toContain(
      'access-token',
    );
  });

  it('is no session when it was tampered with', async () => {
    const value = await sealSession(session(now() + 900), SECRET);
    const parts = value.split('.');
    // The ciphertext, with its first character changed.
    parts[3] = (parts[3][0] === 'A' ? 'B' : 'A') + parts[3].slice(1);

    expect(await unsealSession(parts.join('.'), SECRET)).toBeNull();
  });

  it('is no session when it has expired', async () => {
    const value = await sealSession(session(now() - 1), SECRET);

    expect(await unsealSession(value, SECRET)).toBeNull();
  });

  it('is no session under another secret', async () => {
    const value = await sealSession(session(now() + 900), SECRET);

    expect(await unsealSession(value, OTHER_SECRET)).toBeNull();
  });

  it('is no session without when its tokens were issued', async () => {
    // As the cookie of before the renewal existed.
    const { issuedAt: _issuedAt, expiresAt, ...claims } = session(now() + 900);
    const value = await new EncryptJWT(claims)
      .setProtectedHeader({ alg: 'dir', enc: 'A256GCM' })
      .setExpirationTime(expiresAt)
      .encrypt(Buffer.from(SECRET, 'base64'));

    expect(await unsealSession(value, SECRET)).toBeNull();
  });

  it.each(['', 'not-a-jwe', 'a.b.c.d.e'])(
    'is no session when the value is %j',
    async (value) => {
      expect(await unsealSession(value, SECRET)).toBeNull();
    },
  );
});
