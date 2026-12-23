import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  EXPIRED_ORGANIZATION_COOKIE,
  EXPIRED_SESSION_COOKIE,
  SESSION_COOKIE,
} from '@/lib/session/cookie';
import type { FakeAuthReport } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { logout } from './actions';

vi.mock('next/headers', () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

// As Next: a redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';

describe('CA-21: logout', () => {
  const fake = useFakeApi();
  const set = vi.fn();

  beforeEach(async () => {
    const value = await fake.signIn(ANA);
    set.mockReset();
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        name === SESSION_COOKIE ? { name, value } : undefined,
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

  const sessions = async () =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).sessions;

  /** The browser drops both cookies, and goes to the login of the home. */
  function expectSignedOut() {
    expect(set.mock.calls).toEqual([
      EXPIRED_SESSION_COOKIE,
      EXPIRED_ORGANIZATION_COOKIE,
    ]);
    expect(redirect).toHaveBeenCalledExactlyOnceWith('/login?next=%2F');
  }

  it('ends the session, drops the cookies and goes to the login', async () => {
    await expect(logout()).rejects.toBe(REDIRECTED);

    expect(await sessions()).toEqual([{ email: ANA, ended: true }]);
    expectSignedOut();
  });

  it('signs out of the browser even when the API does not answer', async () => {
    fake.setState('offline');

    await expect(logout()).rejects.toBe(REDIRECTED);

    expect(await sessions()).toEqual([{ email: ANA, ended: false }]);
    expectSignedOut();
  });
});
