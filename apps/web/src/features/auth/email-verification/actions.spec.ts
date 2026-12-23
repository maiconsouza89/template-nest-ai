import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import {
  EMAIL_VERIFIED_ACCOUNT_PATH,
  gettingStartedPath,
} from '@/lib/navigation';
import { EXPIRED_SESSION_COOKIE, SESSION_COOKIE } from '@/lib/session/cookie';
import { type FakeAuthReport } from '../../../../test/fake-api';
import { problem } from '../../../../test/problem';
import { useFakeApi } from '../../../../test/unit-api';
import { resendEmailVerification, verifyEmail } from './actions';

vi.mock('next/headers', () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

// As Next: a redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';

const verify = (token?: string) => {
  const form = new FormData();
  if (token !== undefined) form.set('token', token);
  return verifyEmail({ status: 'idle' }, form);
};

describe('CA-21: the actions of the verification of the email', () => {
  const fake = useFakeApi();
  const set = vi.fn();
  /** The token of the session cookie of the browser, if any. */
  let session: string | undefined;

  beforeEach(() => {
    session = undefined;
    set.mockReset();
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        name === SESSION_COOKIE && session
          ? { name, value: session }
          : undefined,
      set,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(headers).mockResolvedValue(
      new Headers() as unknown as Awaited<ReturnType<typeof headers>>,
    );
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  const report = async () =>
    (await fake.drive('GET', '/__auth')) as FakeAuthReport;

  const unverify = (email: string) =>
    fake.drive('POST', '/__auth/unverify', { email });

  /** The token of a new verification link of `email`, no longer verified. */
  async function linkOf(email: typeof ANA | typeof BIA): Promise<string> {
    await unverify(email);
    const { response } = await fake
      .client(await fake.signIn(email))
      .POST('/api/v1/auth/email/verification');
    expect(response.status).toBe(202);
    return fake.lastToken('email-verification', email);
  }

  describe('verifyEmail', () => {
    it('goes to the getting started, for the owner of the active organization', async () => {
      const token = await linkOf(ANA);
      session = await fake.signIn(ANA);

      await expect(verify(token)).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        gettingStartedPath('organization'),
      );
    });

    it('goes to the account, telling it, for who is not the owner', async () => {
      await fake.addMember(BIA, 'member');
      const token = await linkOf(BIA);
      session = await fake.signIn(BIA);

      await expect(verify(token)).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        EMAIL_VERIFIED_ACCOUNT_PATH,
      );
    });

    it('tells the email is confirmed, and there is no session', async () => {
      await expect(verify(await linkOf(ANA))).resolves.toEqual({
        status: 'verified',
        signedIn: false,
      });
    });

    it('tells the same with a session of another account, which stays unverified', async () => {
      const token = await linkOf(ANA);
      await unverify(BIA);
      session = await fake.signIn(BIA);

      await expect(verify(token)).resolves.toEqual({
        status: 'verified',
        signedIn: true,
      });

      const { data } = await fake.client(session).GET('/api/v1/users/me');
      expect(data?.emailVerified).toBe(false);
      expect(redirect).not.toHaveBeenCalled();
    });

    it.each(['none', 'unverified', 'verified'] as const)(
      'tells a link already used is of no use, with the email of the session "%s"',
      async (account) => {
        const token = await linkOf(BIA);
        await verify(token);
        if (account === 'unverified') await unverify(ANA);
        if (account !== 'none') session = await fake.signIn(ANA);

        await expect(verify(token)).resolves.toEqual({
          status: 'invalid',
          account,
        });
      },
    );

    it('tells the same of a link without a token, without sending it', async () => {
      await expect(verify()).resolves.toEqual({
        status: 'invalid',
        account: 'none',
      });

      expect((await report()).requests).toEqual([]);
    });

    it('tells the same of a token the API refuses as a value', async () => {
      // The fake API answers 422 for any token it does not know.
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        Response.json(
          problem('validation_error', [
            { path: 'token', message: 'Invalid token.' },
          ]),
          { status: 400 },
        ),
      );

      await expect(verify('not a token')).resolves.toEqual({
        status: 'invalid',
        account: 'none',
      });
    });

    it('tells when the API does not answer', async () => {
      fake.setState('offline');

      await expect(verify('a-token')).resolves.toEqual({
        status: 'failed',
        message: GENERIC_ERROR,
      });
    });
  });

  describe('resendEmailVerification', () => {
    it('sends another link to the email of the account', async () => {
      await unverify(ANA);
      session = await fake.signIn(ANA);

      await expect(resendEmailVerification()).resolves.toEqual({
        status: 'sent',
      });

      expect((await report()).emails).toMatchObject([
        { kind: 'email-verification', to: ANA },
      ]);
    });

    it('asks to wait, once too many links were asked for', async () => {
      session = await fake.signIn(ANA);
      for (let asked = 0; asked < 3; asked += 1) {
        await resendEmailVerification();
      }

      await expect(resendEmailVerification()).resolves.toEqual({
        status: 'failed',
        message: 'Aguarde alguns minutos para pedir outro link.',
      });
    });

    it('tells when the API does not answer', async () => {
      session = await fake.signIn(ANA);
      fake.setState('offline');

      await expect(resendEmailVerification()).resolves.toEqual({
        status: 'failed',
        message: GENERIC_ERROR,
      });
    });

    it('goes to the login without a session, back to the account', async () => {
      await expect(resendEmailVerification()).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        '/login?next=%2Faccount',
      );
    });

    it('drops the cookie of a session the API refused, and goes to the login', async () => {
      session = await fake.signIn(ANA);
      await fake.drive('POST', '/__auth/revoke');

      await expect(resendEmailVerification()).rejects.toBe(REDIRECTED);

      expect(set).toHaveBeenCalledExactlyOnceWith(...EXPIRED_SESSION_COOKIE);
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        '/login?next=%2Faccount',
      );
    });
  });
});
