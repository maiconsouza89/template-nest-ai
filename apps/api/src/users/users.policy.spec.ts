import { UsersPolicy } from './users.policy.js';
import type { UserAccount } from './users.service.js';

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

describe('UsersPolicy', () => {
  const policy = new UsersPolicy();

  describe('list', () => {
    it('allows an admin', () => {
      expect(policy.list({ ...user, role: 'admin' })).toBe(true);
    });

    it('denies a user and a guest', () => {
      expect(policy.list(user)).toBe(false);
      expect(policy.list(null)).toBe(false);
    });
  });
});
