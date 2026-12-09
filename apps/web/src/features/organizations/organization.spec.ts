import { roleLabel } from './organization';

describe('roleLabel', () => {
  it.each([
    ['owner', 'proprietário'],
    ['admin', 'administrador'],
    ['member', 'membro'],
  ] as const)('names the role %s %s', (role, label) => {
    expect(roleLabel(role)).toBe(label);
  });
});
