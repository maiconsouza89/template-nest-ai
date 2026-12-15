import { isOnlyOwner } from './only-owner';

describe('isOnlyOwner', () => {
  it('CA-26: is the owner of an organization of one owner', () => {
    expect(isOnlyOwner({ role: 'owner', ownerCount: 1 })).toBe(true);
  });

  it('is not one owner of several', () => {
    expect(isOnlyOwner({ role: 'owner', ownerCount: 2 })).toBe(false);
  });

  it('is not another role', () => {
    expect(isOnlyOwner({ role: 'admin', ownerCount: 1 })).toBe(false);
    expect(isOnlyOwner({ role: 'member', ownerCount: 1 })).toBe(false);
  });
});
