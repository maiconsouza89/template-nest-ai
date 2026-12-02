import type { UserAccount } from '../users/users.service.js';
import { TasksPolicy } from './tasks.policy.js';

const user: UserAccount = {
  id: '0198c0de-0000-7000-8000-000000000000',
  email: 'ana@example.com',
  emailVerified: true,
  role: 'user',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('TasksPolicy', () => {
  const policy = new TasksPolicy();

  describe('manage', () => {
    it('allows a signed-in account of any role', () => {
      expect(policy.manage(user)).toBe(true);
      expect(policy.manage({ ...user, role: 'admin' })).toBe(true);
    });

    it('denies a guest', () => {
      expect(policy.manage(null)).toBe(false);
    });
  });

  it('has no before() that would let an admin through', () => {
    expect('before' in policy).toBe(false);
  });
});
