import type { Member, OrganizationRole } from '../organization';
import { memberActionsOf } from './member-actions';

const VIEWER = '0198c0de-0000-7000-8000-000000000001';

const member = (role: OrganizationRole, userId = 'other'): Member => ({
  userId,
  email: 'bia@example.com',
  name: null,
  role,
  joinedAt: '2026-12-01T12:00:00.000Z',
  photoUrl: null,
});

describe('memberActionsOf', () => {
  it.each([
    ['owner', 'owner', { changeRole: true, remove: true }],
    ['owner', 'admin', { changeRole: true, remove: true }],
    ['owner', 'member', { changeRole: true, remove: true }],
    ['admin', 'owner', { changeRole: false, remove: false }],
    ['admin', 'admin', { changeRole: false, remove: false }],
    ['admin', 'member', { changeRole: false, remove: true }],
    ['member', 'owner', { changeRole: false, remove: false }],
    ['member', 'admin', { changeRole: false, remove: false }],
    ['member', 'member', { changeRole: false, remove: false }],
  ] as const)(
    'gives an %s, on the row of a %s, %o',
    (viewerRole, memberRole, actions) => {
      expect(memberActionsOf(viewerRole, VIEWER, member(memberRole))).toEqual(
        actions,
      );
    },
  );

  it('never removes on the row of who sees it; an owner changes its own role', () => {
    expect(memberActionsOf('owner', VIEWER, member('owner', VIEWER))).toEqual({
      changeRole: true,
      remove: false,
    });
    expect(memberActionsOf('admin', VIEWER, member('admin', VIEWER))).toEqual({
      changeRole: false,
      remove: false,
    });
  });

  it('gives nothing without who sees it', () => {
    expect(memberActionsOf('owner', null, member('member'))).toEqual({
      changeRole: false,
      remove: false,
    });
  });
});
