import type { Invitation } from '../organization';
import { invitationActionsOf } from './invitation-actions';

const invitation = (role: Invitation['role']): Invitation => ({
  id: '0198c0de-0000-7000-9000-000000000001',
  email: 'eva@example.com',
  role,
  invitedBy: {
    id: '0198c0de-0000-7000-8000-000000000001',
    email: 'ana@example.com',
    name: null,
    photoUrl: null,
  },
  expiresAt: '2026-12-22T12:00:00.000Z',
});

describe('invitationActionsOf', () => {
  it.each([
    ['owner', 'admin', { resend: true, cancel: true }],
    ['owner', 'member', { resend: true, cancel: true }],
    ['admin', 'admin', { resend: false, cancel: true }],
    ['admin', 'member', { resend: true, cancel: true }],
    ['member', 'admin', { resend: false, cancel: false }],
    ['member', 'member', { resend: false, cancel: false }],
  ] as const)(
    'gives an %s, on the row of an invitation as %s, %o',
    (viewerRole, role, actions) => {
      expect(invitationActionsOf(viewerRole, invitation(role))).toEqual(
        actions,
      );
    },
  );
});
