import { canInvite } from './organization-roles';

describe('canInvite', () => {
  it('is true for the owner and the admins, and false for the members', () => {
    expect(canInvite('owner')).toBe(true);
    expect(canInvite('admin')).toBe(true);
    expect(canInvite('member')).toBe(false);
  });
});
