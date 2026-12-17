import type { UserAccount } from '../users/users.service.js';
import { OrganizationsPolicy } from './organizations.policy.js';
import type { Member } from './organizations.repository.js';
import type { OrganizationRole } from './organizations.table.js';

const user: UserAccount = {
  id: '0198c0de-0000-7000-8000-000000000000',
  email: 'ana@example.com',
  name: 'Ana Souza',
  emailVerified: true,
  role: 'user',
  photoKey: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

const as = (role: OrganizationRole): Member => ({
  userId: user.id,
  email: user.email,
  name: user.name,
  photoKey: null,
  role,
  joinedAt: new Date('2026-01-01T00:00:00Z'),
});

describe('OrganizationsPolicy', () => {
  const policy = new OrganizationsPolicy();

  describe('rename', () => {
    it('allows an owner and an admin', () => {
      expect(policy.rename(user, as('owner'))).toBe(true);
      expect(policy.rename(user, as('admin'))).toBe(true);
    });

    it('denies a member, even an admin of the system', () => {
      expect(policy.rename({ ...user, role: 'admin' }, as('member'))).toBe(
        false,
      );
    });
  });

  describe('changeMemberRole', () => {
    it('allows an owner', () => {
      expect(policy.changeMemberRole(user, as('owner'))).toBe(true);
    });

    it('denies an admin and a member', () => {
      expect(policy.changeMemberRole(user, as('admin'))).toBe(false);
      expect(policy.changeMemberRole(user, as('member'))).toBe(false);
    });
  });

  describe.each(['transferOwnership', 'delete'] as const)('%s', (ability) => {
    it('allows an owner', () => {
      expect(policy[ability](user, as('owner'))).toBe(true);
    });

    it('denies an admin and a member, even an admin of the system', () => {
      expect(policy[ability](user, as('admin'))).toBe(false);
      expect(policy[ability]({ ...user, role: 'admin' }, as('member'))).toBe(
        false,
      );
    });
  });

  describe('invite', () => {
    it('lets an owner invite an admin or a member', () => {
      expect(policy.invite(user, as('owner'), 'admin')).toBe(true);
      expect(policy.invite(user, as('owner'), 'member')).toBe(true);
    });

    it('lets an admin invite a member, and no admin', () => {
      expect(policy.invite(user, as('admin'), 'member')).toBe(true);
      expect(policy.invite(user, as('admin'), 'admin')).toBe(false);
    });

    it('denies a member', () => {
      expect(policy.invite(user, as('member'), 'member')).toBe(false);
    });
  });

  describe('manageInvitations', () => {
    it('allows an owner and an admin', () => {
      expect(policy.manageInvitations(user, as('owner'))).toBe(true);
      expect(policy.manageInvitations(user, as('admin'))).toBe(true);
    });

    it('denies a member', () => {
      expect(policy.manageInvitations(user, as('member'))).toBe(false);
    });
  });

  describe('removeMember', () => {
    it('lets an owner remove anyone', () => {
      for (const role of ['owner', 'admin', 'member'] as const) {
        expect(policy.removeMember(user, as('owner'), as(role))).toBe(true);
      }
    });

    it('lets an admin remove a member, and no admin or owner', () => {
      expect(policy.removeMember(user, as('admin'), as('member'))).toBe(true);
      expect(policy.removeMember(user, as('admin'), as('admin'))).toBe(false);
      expect(policy.removeMember(user, as('admin'), as('owner'))).toBe(false);
    });

    it('denies a member', () => {
      expect(policy.removeMember(user, as('member'), as('member'))).toBe(false);
    });
  });
});
