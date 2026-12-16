import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import {
  actionRefusedPath,
  memberRemovedPath,
  roleChangedPath,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
  memberCursor,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { ORGANIZATION_PROBLEMS } from '../organization-problems';
import {
  changeRoleAction,
  loadMoreMembersAction,
  removeMemberAction,
} from './actions';
import { INITIAL_MEMBER_ACTION_STATE } from './member-action-state';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: a redirect, or ending the session, ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ACME = FAKE_ORGANIZATION.id;
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const MEMBERS = `/organizations/${ACME}/members`;

describe('the actions of the tab Members', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(refresh).mockReset();
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
  });

  const signInAs = async (email: 'ana@example.com' | 'bia@example.com') =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn(email)));

  /** The members of Acme, as ana reads them. */
  async function acmeMembers() {
    const { data } = await fake
      .client(await fake.signIn(ANA))
      .GET('/api/v1/organizations/{organizationId}/members', {
        params: { path: { organizationId: ACME }, query: { limit: 100 } },
      });
    return data!.items;
  }

  const userIdOf = async (email: string) =>
    (await acmeMembers()).find((member) => member.email === email)!.userId;

  const roleInAcme = async (email: string) =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).memberships.find(
      (membership) =>
        membership.organizationId === ACME && membership.email === email,
    )?.role;

  /** The form of a dialog about the member of `email`. */
  const formOf = async (email: string, role?: string) => {
    const form = new FormData();
    form.set('organizationId', ACME);
    form.set('userId', await userIdOf(email));
    form.set('email', email);
    if (role) form.set('role', role);
    return form;
  };

  describe('changeRoleAction', () => {
    it('changes the role and shows the tab again, with the notice', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA, 'admin');
      await signInAs(ANA);

      await expect(
        changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(roleChangedPath(ACME, BIA));
      expect(refresh).toHaveBeenCalled();
      expect(await roleInAcme(BIA)).toBe('admin');
    });

    it('shows the tab General with the refusal, when the role no longer may', async () => {
      await fake.addMember(BIA, 'admin');
      const form = await formOf(ANA, 'member');
      await signInAs(BIA);

      await expect(
        changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'general', 'forbidden'),
      );
      expect(await roleInAcme(ANA)).toBe('owner');
    });

    it('shows the tab again, telling the member is gone', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA, 'admin');
      await fake.drive('DELETE', `/__organizations/${ACME}/members`, {
        email: BIA,
      });
      await signInAs(ANA);

      await expect(
        changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'members', 'member_not_found', BIA),
      );
    });

    it('keeps another refusal in the dialog: the last owner', async () => {
      const form = await formOf(ANA, 'admin');
      await signInAs(ANA);

      const state = await changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form);

      expect(state).toEqual({
        values: {},
        formError: ORGANIZATION_PROBLEMS.last_owner,
      });
      expect(redirect).not.toHaveBeenCalled();
      expect(await roleInAcme(ANA)).toBe('owner');
    });

    it('tells, in the dialog, an email not verified', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA, 'admin');
      await fake.drive('POST', '/__auth/unverify', { email: ANA });
      await signInAs(ANA);

      const state = await changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form);

      expect(state).toEqual({
        values: {},
        formError: ORGANIZATION_PROBLEMS.email_unverified,
        unverified: true,
      });
    });

    it('tells, in the dialog, when the API does not answer', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA, 'admin');
      await signInAs(ANA);
      fake.setState('offline');

      const state = await changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form);

      expect(state).toEqual({ values: {}, formError: GENERIC_ERROR });
    });

    it('goes to the login without a session, back to the tab', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA, 'admin');
      vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

      await expect(
        changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent(MEMBERS)}`,
      );
    });

    it('ends the session the API refused, back to the tab', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA, 'admin');
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await expect(
        changeRoleAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(endRefusedSession).toHaveBeenCalledWith(MEMBERS);
    });
  });

  describe('removeMemberAction', () => {
    it('removes the member and shows the tab again, with the notice', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA);
      await signInAs(ANA);

      await expect(
        removeMemberAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(memberRemovedPath(ACME, BIA));
      expect(refresh).toHaveBeenCalled();
      expect(await roleInAcme(BIA)).toBeUndefined();
    });

    it('shows the tab General with the refusal, when the role no longer may', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(ANA);
      await signInAs(BIA);

      await expect(
        removeMemberAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'general', 'forbidden'),
      );
    });

    it('shows the tab again, telling the member is gone', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA);
      await fake.drive('DELETE', `/__organizations/${ACME}/members`, {
        email: BIA,
      });
      await signInAs(ANA);

      await expect(
        removeMemberAction(INITIAL_MEMBER_ACTION_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'members', 'member_not_found', BIA),
      );
    });

    it('keeps another refusal in the dialog, and the member', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA);
      await fake.drive('POST', '/__auth/unverify', { email: ANA });
      await signInAs(ANA);

      const state = await removeMemberAction(INITIAL_MEMBER_ACTION_STATE, form);

      expect(state).toEqual({
        values: {},
        formError: ORGANIZATION_PROBLEMS.email_unverified,
        unverified: true,
      });
      expect(await roleInAcme(BIA)).toBe('member');
    });

    it('tells, in the dialog, when the API does not answer', async () => {
      await fake.addMember(BIA, 'member');
      const form = await formOf(BIA);
      await signInAs(ANA);
      fake.setState('offline');

      const state = await removeMemberAction(INITIAL_MEMBER_ACTION_STATE, form);

      expect(state).toEqual({ values: {}, formError: GENERIC_ERROR });
    });
  });

  describe('loadMoreMembersAction', () => {
    /** Acme with 21 members: ana, then 20 with no account. */
    async function crowdAcme() {
      for (let index = 1; index <= 20; index += 1) {
        await fake.addMember(
          `membro-${String(index).padStart(2, '0')}@example.com`,
          'member',
        );
      }
      return acmeMembers();
    }

    it('gives back the page after the cursor', async () => {
      const members = await crowdAcme();
      await signInAs(ANA);

      expect(
        await loadMoreMembersAction(ACME, undefined, memberCursor(members[19])),
      ).toEqual({ ok: true, items: [members[20]], nextCursor: null });
    });

    it('keeps the search', async () => {
      const members = await crowdAcme();
      await signInAs(ANA);

      expect(
        await loadMoreMembersAction(
          ACME,
          ` ${members[20].email} `,
          memberCursor(members[19]),
        ),
      ).toEqual({ ok: true, items: [members[20]], nextCursor: null });
      expect(
        await loadMoreMembersAction(ACME, 'zz', memberCursor(members[19])),
      ).toEqual({ ok: true, items: [], nextCursor: null });
    });

    it('reads a search that is not a text as none', async () => {
      const members = await crowdAcme();
      await signInAs(ANA);

      expect(
        await loadMoreMembersAction(
          ACME,
          42 as unknown as string,
          memberCursor(members[19]),
        ),
      ).toEqual({ ok: true, items: [members[20]], nextCursor: null });
    });

    it.each([[''], [undefined], [42]])(
      'refuses the cursor %s, with no call',
      async (cursor) => {
        await signInAs(ANA);

        expect(
          await loadMoreMembersAction(
            ACME,
            undefined,
            cursor as unknown as string,
          ),
        ).toEqual({ ok: false });
        expect(getAuthenticatedApi).not.toHaveBeenCalled();
      },
    );

    it('tells it could not read the page when the API does not answer', async () => {
      const members = await crowdAcme();
      await signInAs(ANA);
      fake.setState('offline');

      expect(
        await loadMoreMembersAction(ACME, undefined, memberCursor(members[19])),
      ).toEqual({ ok: false });
    });

    it('shows the tab again when the account is no longer a member', async () => {
      const members = await crowdAcme();
      await signInAs(BIA);

      await expect(
        loadMoreMembersAction(ACME, 'membro', memberCursor(members[19])),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(`${MEMBERS}?q=membro`);
    });

    it('goes to the login without a session, back to the tab with the search', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

      await expect(loadMoreMembersAction(ACME, 'bia', 'cursor')).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent(`${MEMBERS}?q=bia`)}`,
      );
    });

    it('ends the session the API refused, back to the tab', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await expect(
        loadMoreMembersAction(ACME, undefined, 'cursor'),
      ).rejects.toBe(REDIRECTED);

      expect(endRefusedSession).toHaveBeenCalledWith(MEMBERS);
    });
  });
});
