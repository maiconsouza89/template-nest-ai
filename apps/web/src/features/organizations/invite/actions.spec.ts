import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import {
  actionRefusedPath,
  invitationCancelledPath,
  invitationResentPath,
  invitationSentPath,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import type { Invitation } from '../organization';
import { INITIAL_DIALOG_STATE } from '../organization-dialog-error';
import { ORGANIZATION_PROBLEMS } from '../organization-problems';
import {
  cancelInvitationAction,
  inviteAction,
  loadMoreInvitationsAction,
  resendInvitationAction,
} from './actions';
import { INITIAL_INVITE_STATE } from './invite-form-state';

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
const EVA = 'eva@example.com';
const INVITATIONS = `/organizations/${ACME}/invitations`;
const MEMBERS = `/organizations/${ACME}/members`;

describe('the actions of the invitations', () => {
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

  /** The pending invitations of Acme, as ana reads them. */
  async function acmeInvitations(): Promise<Invitation[]> {
    const { data } = await fake
      .client(await fake.signIn(ANA))
      .GET('/api/v1/organizations/{organizationId}/invitations', {
        params: { path: { organizationId: ACME }, query: { limit: 100 } },
      });
    return data!.items;
  }

  const invitationEmails = async (to: string) =>
    (
      (await fake.drive('GET', '/__auth')) as {
        emails: { kind: string; to: string }[];
      }
    ).emails.filter((sent) => sent.kind === 'invitation' && sent.to === to);

  describe('inviteAction', () => {
    const inviteForm = (
      email: string,
      { role = 'member', tab }: { role?: string; tab?: string } = {},
    ) => {
      const form = new FormData();
      form.set('organizationId', ACME);
      form.set('email', email);
      form.set('role', role);
      if (tab) form.set('tab', tab);
      return form;
    };

    it('CA-19: invites and shows the tab Members again, with the notice', async () => {
      await signInAs(ANA);

      await expect(
        inviteAction(INITIAL_INVITE_STATE, inviteForm(EVA, { tab: 'members' })),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        invitationSentPath(ACME, 'members', EVA),
      );
      expect(refresh).toHaveBeenCalled();
      expect(await acmeInvitations()).toMatchObject([
        { email: EVA, role: 'member' },
      ]);
    });

    it.each([['invitations'], ['other'], [undefined]])(
      'shows the tab Invitations again for the tab %s',
      async (tab) => {
        await signInAs(ANA);

        await expect(
          inviteAction(
            INITIAL_INVITE_STATE,
            inviteForm(EVA, { role: 'admin', tab }),
          ),
        ).rejects.toBe(REDIRECTED);

        expect(redirect).toHaveBeenCalledWith(
          invitationSentPath(ACME, 'invitations', EVA),
        );
      },
    );

    it('gives back the email the browser should have refused, with no call', async () => {
      const state = await inviteAction(
        INITIAL_INVITE_STATE,
        inviteForm('eva', { role: 'admin' }),
      );

      expect(state).toEqual({
        values: { email: 'eva', role: 'admin' },
        fieldErrors: { email: 'Informe um email válido' },
      });
      expect(getAuthenticatedApi).not.toHaveBeenCalled();
    });

    it('shows the tab General with the refusal, when the role no longer may', async () => {
      await fake.addMember(BIA, 'member');
      await signInAs(BIA);

      await expect(
        inviteAction(INITIAL_INVITE_STATE, inviteForm(EVA)),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'general', 'forbidden'),
      );
    });

    it('CA-20: keeps the email of a member in the dialog, under its field', async () => {
      await fake.addMember(BIA, 'member');
      await signInAs(ANA);

      const state = await inviteAction(INITIAL_INVITE_STATE, inviteForm(BIA));

      expect(state).toEqual({
        values: { email: BIA, role: 'member' },
        fieldErrors: { email: ORGANIZATION_PROBLEMS.already_member },
      });
      expect(redirect).not.toHaveBeenCalled();
      expect(await acmeInvitations()).toEqual([]);
    });

    it('keeps a failed email in the dialog, without reading the tab again', async () => {
      await signInAs(ANA);
      await fake.drive('POST', '/__invitations/fail-next');

      const state = await inviteAction(INITIAL_INVITE_STATE, inviteForm(EVA));

      expect(state).toEqual({
        values: { email: EVA, role: 'member' },
        formError: ORGANIZATION_PROBLEMS.email_delivery_failed,
      });
      expect(refresh).not.toHaveBeenCalled();
      expect(redirect).not.toHaveBeenCalled();
    });

    it('tells, in the dialog, when the API does not answer', async () => {
      await signInAs(ANA);
      fake.setState('offline');

      const state = await inviteAction(INITIAL_INVITE_STATE, inviteForm(EVA));

      expect(state).toEqual({
        values: { email: EVA, role: 'member' },
        formError: GENERIC_ERROR,
      });
    });

    it('goes to the login without a session, back to the tab it was opened from', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

      await expect(
        inviteAction(INITIAL_INVITE_STATE, inviteForm(EVA, { tab: 'members' })),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent(MEMBERS)}`,
      );
    });

    it('ends the session the API refused, back to the tab', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await expect(
        inviteAction(INITIAL_INVITE_STATE, inviteForm(EVA)),
      ).rejects.toBe(REDIRECTED);

      expect(endRefusedSession).toHaveBeenCalledWith(INVITATIONS);
    });
  });

  describe('resendInvitationAction', () => {
    it('CA-23: invites again and shows the tab again, with the notice', async () => {
      await fake.invite(EVA);
      const [before] = await acmeInvitations();
      await signInAs(ANA);

      await expect(resendInvitationAction(ACME, EVA, 'member')).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(invitationResentPath(ACME, EVA));
      expect(refresh).toHaveBeenCalled();
      const after = await acmeInvitations();
      expect(after).toHaveLength(1);
      expect(after[0].id).not.toBe(before.id);
      expect(await invitationEmails(EVA)).toHaveLength(2);
    });

    it('shows the tab General with the refusal, when the role no longer may', async () => {
      await fake.addMember(BIA, 'admin');
      await signInAs(BIA);

      await expect(resendInvitationAction(ACME, EVA, 'admin')).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'general', 'forbidden'),
      );
    });

    it('shows the tab again with the refusal: a failed email', async () => {
      await fake.invite(EVA);
      await fake.drive('POST', '/__invitations/fail-next');
      await signInAs(ANA);

      await expect(resendInvitationAction(ACME, EVA, 'member')).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'invitations', 'email_delivery_failed', EVA),
      );
      expect(await acmeInvitations()).toEqual([]);
    });

    it('shows the tab again with the generic refusal when the API does not answer', async () => {
      await signInAs(ANA);
      fake.setState('offline');

      await expect(resendInvitationAction(ACME, EVA, 'member')).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'invitations', undefined, EVA),
      );
    });

    it.each([
      [42, 'member'],
      ['', 'member'],
      [EVA, 'owner'],
      [EVA, 42],
    ])('makes no call for the email %s as %s', async (email, role) => {
      await signInAs(ANA);

      await expect(
        resendInvitationAction(
          ACME,
          email as unknown as string,
          role as unknown as Invitation['role'],
        ),
      ).resolves.toBeUndefined();

      expect(getAuthenticatedApi).not.toHaveBeenCalled();
      expect(redirect).not.toHaveBeenCalled();
    });

    it('goes to the login without a session, back to the tab', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

      await expect(resendInvitationAction(ACME, EVA, 'member')).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent(INVITATIONS)}`,
      );
    });

    it('ends the session the API refused, back to the tab', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await expect(resendInvitationAction(ACME, EVA, 'member')).rejects.toBe(
        REDIRECTED,
      );

      expect(endRefusedSession).toHaveBeenCalledWith(INVITATIONS);
    });
  });

  describe('cancelInvitationAction', () => {
    const cancelForm = (invitation: Invitation) => {
      const form = new FormData();
      form.set('organizationId', ACME);
      form.set('invitationId', invitation.id);
      form.set('email', invitation.email);
      return form;
    };

    async function invitationOfEva() {
      await fake.invite(EVA);
      return (await acmeInvitations())[0];
    }

    it('CA-24: cancels and shows the tab again, with the notice', async () => {
      const form = cancelForm(await invitationOfEva());
      await signInAs(ANA);

      await expect(
        cancelInvitationAction(INITIAL_DIALOG_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(invitationCancelledPath(ACME, EVA));
      expect(refresh).toHaveBeenCalled();
      expect(await acmeInvitations()).toEqual([]);
    });

    it('shows the tab General with the refusal, when the role no longer may', async () => {
      const form = cancelForm(await invitationOfEva());
      await fake.addMember(BIA, 'member');
      await signInAs(BIA);

      await expect(
        cancelInvitationAction(INITIAL_DIALOG_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'general', 'forbidden'),
      );
    });

    it('shows the tab again, telling the invitation is gone', async () => {
      const form = cancelForm(await invitationOfEva());
      await fake.drive('POST', '/__invitations/cancel');
      await signInAs(ANA);

      await expect(
        cancelInvitationAction(INITIAL_DIALOG_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'invitations', 'invitation_not_found'),
      );
    });

    it('keeps another refusal in the dialog, and the invitation', async () => {
      const form = cancelForm(await invitationOfEva());
      await signInAs(ANA);
      fake.setState('offline');

      const state = await cancelInvitationAction(INITIAL_DIALOG_STATE, form);

      expect(state).toEqual({ values: {}, formError: GENERIC_ERROR });
      expect(redirect).not.toHaveBeenCalled();
      fake.setState('ok');
      expect(await acmeInvitations()).toHaveLength(1);
    });

    it('goes to the login without a session, back to the tab', async () => {
      const form = cancelForm(await invitationOfEva());
      vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

      await expect(
        cancelInvitationAction(INITIAL_DIALOG_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent(INVITATIONS)}`,
      );
    });

    it('ends the session the API refused, back to the tab', async () => {
      const form = cancelForm(await invitationOfEva());
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await expect(
        cancelInvitationAction(INITIAL_DIALOG_STATE, form),
      ).rejects.toBe(REDIRECTED);

      expect(endRefusedSession).toHaveBeenCalledWith(INVITATIONS);
    });
  });

  describe('loadMoreInvitationsAction', () => {
    /** Acme with 21 invitations. */
    async function crowdAcme() {
      for (let index = 1; index <= 21; index += 1) {
        await fake.invite(
          `convidado-${String(index).padStart(2, '0')}@example.com`,
        );
      }
      return acmeInvitations();
    }

    it('gives back the page after the cursor', async () => {
      const invitations = await crowdAcme();
      await signInAs(ANA);

      expect(await loadMoreInvitationsAction(ACME, invitations[19].id)).toEqual(
        { ok: true, items: [invitations[20]], nextCursor: null },
      );
    });

    it.each([[''], [undefined], [42]])(
      'refuses the cursor %s, with no call',
      async (cursor) => {
        await signInAs(ANA);

        expect(
          await loadMoreInvitationsAction(ACME, cursor as unknown as string),
        ).toEqual({ ok: false });
        expect(getAuthenticatedApi).not.toHaveBeenCalled();
      },
    );

    it('tells it could not read the page when the API does not answer', async () => {
      const invitations = await crowdAcme();
      await signInAs(ANA);
      fake.setState('offline');

      expect(await loadMoreInvitationsAction(ACME, invitations[19].id)).toEqual(
        { ok: false },
      );
    });

    it('shows the tab again when the account no longer sees the invitations', async () => {
      const invitations = await crowdAcme();
      await fake.addMember(BIA, 'member');
      await signInAs(BIA);

      await expect(
        loadMoreInvitationsAction(ACME, invitations[19].id),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(INVITATIONS);
    });

    it('shows the tab again when the account is no longer a member', async () => {
      const invitations = await crowdAcme();
      await signInAs(BIA);

      await expect(
        loadMoreInvitationsAction(ACME, invitations[19].id),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(INVITATIONS);
    });

    it('goes to the login without a session, back to the tab', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

      await expect(loadMoreInvitationsAction(ACME, 'cursor')).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(
        `/login?next=${encodeURIComponent(INVITATIONS)}`,
      );
    });

    it('ends the session the API refused, back to the tab', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await expect(loadMoreInvitationsAction(ACME, 'cursor')).rejects.toBe(
        REDIRECTED,
      );

      expect(endRefusedSession).toHaveBeenCalledWith(INVITATIONS);
    });
  });
});
