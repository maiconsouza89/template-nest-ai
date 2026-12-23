import { refresh } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ORGANIZATION_COOKIE,
  ORGANIZATION_COOKIE_MAX_AGE,
  SESSION_COOKIE_OPTIONS,
} from '@/lib/session/cookie';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { DEFAULT_NEXT } from '@/lib/session/safe-next';
import { FAKE_ORGANIZATION } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { chooseOrganizationAction } from './actions';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: a redirect, or ending the session, ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const ACME = FAKE_ORGANIZATION.id;

const choose = (organizationId: string, redirectTo?: string) => {
  const form = new FormData();
  form.set('organizationId', organizationId);
  if (redirectTo !== undefined) form.set('redirectTo', redirectTo);
  return chooseOrganizationAction(form);
};

describe('CA-17: chooseOrganizationAction', () => {
  const fake = useFakeApi();
  const set = vi.fn();
  // The active organization of the cookie: none, until a test sets one.
  let active: string | undefined;

  beforeEach(() => {
    active = undefined;
    set.mockReset();
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        name === ORGANIZATION_COOKIE && active !== undefined
          ? { name, value: active }
          : undefined,
      set,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(refresh).mockReset();
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
  });

  const signInAs = async (email: typeof ANA | typeof BIA) =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn(email)));

  /** The id of a new Globex, of `email`. */
  const createGlobex = async (email: string) => {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Globex',
      members: [{ email, role: 'member' }],
    })) as { id: string };
    return id;
  };

  const expectActive = (id: string) =>
    expect(set).toHaveBeenCalledExactlyOnceWith(ORGANIZATION_COOKIE, id, {
      ...SESSION_COOKIE_OPTIONS,
      maxAge: ORGANIZATION_COOKIE_MAX_AGE,
    });

  it('switches the active organization and renders the page again', async () => {
    const globex = await createGlobex(ANA);
    active = ACME;
    await signInAs(ANA);

    await choose(globex);

    expectActive(globex);
    expect(refresh).toHaveBeenCalledOnce();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('takes the first choice, with no active organization yet', async () => {
    const globex = await createGlobex(ANA);
    await signInAs(ANA);

    await choose(globex);

    expectActive(globex);
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('switches and goes to `redirectTo`, a path of the web', async () => {
    const globex = await createGlobex(ANA);
    active = ACME;
    await signInAs(ANA);

    await expect(choose(globex, '/tasks?status=doing')).rejects.toBe(
      REDIRECTED,
    );

    expectActive(globex);
    expect(redirect).toHaveBeenCalledExactlyOnceWith('/tasks?status=doing');
  });

  it.each(['//evil.example.com', ''])(
    'only renders the page again for `redirectTo` "%s"',
    async (redirectTo) => {
      await signInAs(ANA);

      await choose(ACME, redirectTo);

      expectActive(ACME);
      expect(redirect).not.toHaveBeenCalled();
      expect(refresh).toHaveBeenCalledOnce();
    },
  );

  it('writes nothing for an organization the account is not a member of', async () => {
    const globex = await createGlobex(BIA);
    await signInAs(ANA);

    await choose(globex);

    expect(set).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('writes nothing for an account with no organization', async () => {
    await signInAs(BIA);

    await choose(ACME);

    expect(set).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it('writes nothing when the API does not answer', async () => {
    await signInAs(ANA);
    fake.setState('offline');

    await choose(ACME);

    expect(set).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledOnce();
  });

  it.each([
    ['without a session', () => null],
    ['with a session the API refused', () => fake.client('ended')],
  ])(
    'ends the session %s, back to `redirectTo` or the account',
    async (_, api) => {
      vi.mocked(getAuthenticatedApi).mockImplementation(async () => api());

      await expect(choose(ACME, '/tasks')).rejects.toBe(REDIRECTED);
      expect(endRefusedSession).toHaveBeenLastCalledWith('/tasks');

      await expect(choose(ACME)).rejects.toBe(REDIRECTED);
      expect(endRefusedSession).toHaveBeenLastCalledWith(DEFAULT_NEXT);

      expect(set).not.toHaveBeenCalled();
      expect(redirect).not.toHaveBeenCalled();
    },
  );
});
