import { stepDownRoleOf } from './step-down';

const ANA = '0198c0de-0000-7000-8000-000000000001';

describe('stepDownRoleOf', () => {
  it.each([['admin'], ['member']] as const)(
    'asks to step down to %s',
    (role) => {
      expect(stepDownRoleOf({ changeRole: ANA, role }, ANA)).toBe(role);
    },
  );

  it.each([
    ['owner, which changes nothing', { changeRole: ANA, role: 'owner' }],
    ['a role that does not exist', { changeRole: ANA, role: 'foo' }],
    ['no role', { changeRole: ANA }],
    ['many roles', { changeRole: ANA, role: ['admin', 'member'] }],
    ['the row of another member', { changeRole: 'other', role: 'admin' }],
    ['no step asked', {}],
  ])('asks nothing for %s', (_, query) => {
    expect(stepDownRoleOf(query, ANA)).toBeNull();
  });
});
