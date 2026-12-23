import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { ApiClient } from '@/lib/api/client';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { invitationAcceptedPath, invitationPath } from '@/lib/navigation';
import {
  ORGANIZATION_COOKIE,
  ORGANIZATION_COOKIE_MAX_AGE,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from '@/lib/session/cookie';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { FAKE_ORGANIZATION, type FakeAuthReport } from '../../../test/fake-api';
import { problem } from '../../../test/problem';
import { useFakeApi } from '../../../test/unit-api';
import { acceptInvitation, signOutAndContinue } from './actions';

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

const tokenForm = (token: string) => {
  const form = new FormData();
  form.set('token', token);
  return form;
};

const accept = (token: string) =>
  acceptInvitation({ status: 'idle' }, tokenForm(token));

describe('CA-17: the actions of the page of an invitation', () => {
  const fake = useFakeApi();
  const get = vi.fn();
  const set = vi.fn();

  beforeEach(() => {
    get.mockReset();
    set.mockReset();
    vi.mocked(cookies).mockResolvedValue({
      get,
      set,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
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

  const report = async () =>
    (await fake.drive('GET', '/__auth')) as FakeAuthReport;

  const isMember = async (email: string, organizationId: string) =>
    (await report()).memberships.some(
      (member) =>
        member.email === email && member.organizationId === organizationId,
    );

  describe('acceptInvitation', () => {
    it('CA-09 (001-tasks): joins the organization, makes it the active one and goes to the account, telling it', async () => {
      // ana is a member of Acme too, the active one until now.
      const { id: globex } = (await fake.drive('POST', '/__organizations', {
        name: 'Globex',
        members: [{ email: BIA, role: 'owner' }],
      })) as { id: string };
      const { token } = (await fake.drive('POST', '/__invitations', {
        email: ANA,
        organizationId: globex,
      })) as { token: string };
      get.mockReturnValue({
        name: ORGANIZATION_COOKIE,
        value: FAKE_ORGANIZATION.id,
      });
      await signInAs(ANA);

      await expect(accept(token)).rejects.toBe(REDIRECTED);

      expect(await isMember(ANA, globex)).toBe(true);
      expect(set).toHaveBeenCalledExactlyOnceWith(ORGANIZATION_COOKIE, globex, {
        ...SESSION_COOKIE_OPTIONS,
        maxAge: ORGANIZATION_COOKIE_MAX_AGE,
      });
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        invitationAcceptedPath(globex),
      );
    });

    it('goes back to the page of the link when the invitation is no longer valid', async () => {
      const token = await fake.invite(BIA);
      await fake.drive('POST', '/__invitations/cancel');
      await signInAs(BIA);

      await expect(accept(token)).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(invitationPath(token));
      expect(set).not.toHaveBeenCalled();
      expect(await isMember(BIA, FAKE_ORGANIZATION.id)).toBe(false);
    });

    it('goes back to the page of the link when the invitation is of another email', async () => {
      const token = await fake.invite(BIA);
      await signInAs(ANA);

      await expect(accept(token)).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(invitationPath(token));
      expect(set).not.toHaveBeenCalled();
    });

    it('goes back to the page of the link when the API refuses the token as a value', async () => {
      // The fake API answers 422 for any token it does not know.
      vi.mocked(getAuthenticatedApi).mockResolvedValue({
        POST: async () => ({
          error: problem('validation_error'),
          response: new Response(null, { status: 400 }),
        }),
      } as unknown as ApiClient);

      await expect(accept('')).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(invitationPath(''));
      expect(set).not.toHaveBeenCalled();
    });

    it('tells, in the form, when the API does not answer', async () => {
      const token = await fake.invite(BIA);
      await signInAs(BIA);
      fake.setState('offline');

      await expect(accept(token)).resolves.toEqual({
        status: 'failed',
        message: GENERIC_ERROR,
      });

      expect(redirect).not.toHaveBeenCalled();
      expect(set).not.toHaveBeenCalled();
    });

    it('goes to the login without a session, back to the page of the link', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

      await expect(accept('a-token')).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        `/login?next=${encodeURIComponent(invitationPath('a-token'))}`,
      );
    });

    it('ends the session the API refused, back to the page of the link', async () => {
      const token = await fake.invite(BIA);
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client('ended'));

      await expect(accept(token)).rejects.toBe(REDIRECTED);

      expect(endRefusedSession).toHaveBeenCalledExactlyOnceWith(
        invitationPath(token),
      );
      expect(redirect).not.toHaveBeenCalled();
    });
  });

  describe('signOutAndContinue', () => {
    it('ends the session and goes back to the page of the link', async () => {
      const token = await fake.invite(BIA);
      await signInAs(ANA);

      await expect(signOutAndContinue(tokenForm(token))).rejects.toBe(
        REDIRECTED,
      );

      expect((await report()).sessions).toMatchObject([
        { email: ANA, ended: true },
      ]);
      expect(set).toHaveBeenCalledWith(SESSION_COOKIE, '', {
        ...SESSION_COOKIE_OPTIONS,
        maxAge: 0,
      });
      expect(redirect).toHaveBeenCalledExactlyOnceWith(invitationPath(token));
    });
  });
});
