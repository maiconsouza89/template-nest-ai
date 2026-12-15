import {
  canChangeRoles,
  canManageInvitations,
  canManageOwnership,
  canRemove,
  canRename,
  canSeeTab,
  invitableRoles,
} from './organization-abilities';

// As `apps/api/src/organizations/organizations.policy.spec.ts`: the API
// still decides.
describe('organization abilities', () => {
  describe('canRename', () => {
    it('allows an owner and an admin', () => {
      expect(canRename('owner')).toBe(true);
      expect(canRename('admin')).toBe(true);
    });

    it('denies a member', () => {
      expect(canRename('member')).toBe(false);
    });
  });

  describe('canChangeRoles', () => {
    it('allows an owner', () => {
      expect(canChangeRoles('owner')).toBe(true);
    });

    it('denies an admin and a member', () => {
      expect(canChangeRoles('admin')).toBe(false);
      expect(canChangeRoles('member')).toBe(false);
    });
  });

  describe('invitableRoles', () => {
    it('lets an owner invite an admin or a member', () => {
      expect(invitableRoles('owner')).toEqual(['admin', 'member']);
    });

    it('lets an admin invite a member, and no admin', () => {
      expect(invitableRoles('admin')).toEqual(['member']);
    });

    it('denies a member', () => {
      expect(invitableRoles('member')).toEqual([]);
    });
  });

  describe('canManageInvitations', () => {
    it('allows an owner and an admin', () => {
      expect(canManageInvitations('owner')).toBe(true);
      expect(canManageInvitations('admin')).toBe(true);
    });

    it('denies a member', () => {
      expect(canManageInvitations('member')).toBe(false);
    });
  });

  describe('canRemove', () => {
    it('lets an owner remove anyone', () => {
      for (const role of ['owner', 'admin', 'member'] as const) {
        expect(canRemove('owner', role)).toBe(true);
      }
    });

    it('lets an admin remove a member, and no owner or admin', () => {
      expect(canRemove('admin', 'member')).toBe(true);
      expect(canRemove('admin', 'admin')).toBe(false);
      expect(canRemove('admin', 'owner')).toBe(false);
    });

    it('denies a member', () => {
      expect(canRemove('member', 'member')).toBe(false);
    });
  });

  describe('canManageOwnership', () => {
    it('allows an owner', () => {
      expect(canManageOwnership('owner')).toBe(true);
    });

    it('denies an admin and a member', () => {
      expect(canManageOwnership('admin')).toBe(false);
      expect(canManageOwnership('member')).toBe(false);
    });
  });

  describe('canSeeTab', () => {
    it('shows every tab to an owner and an admin', () => {
      for (const role of ['owner', 'admin'] as const) {
        for (const tab of [
          'general',
          'members',
          'invitations',
          'danger',
        ] as const) {
          expect(canSeeTab(role, tab)).toBe(true);
        }
      }
    });

    it('hides the invitations from a member, and only them', () => {
      expect(canSeeTab('member', 'invitations')).toBe(false);
      expect(canSeeTab('member', 'general')).toBe(true);
      expect(canSeeTab('member', 'members')).toBe(true);
      expect(canSeeTab('member', 'danger')).toBe(true);
    });
  });
});
