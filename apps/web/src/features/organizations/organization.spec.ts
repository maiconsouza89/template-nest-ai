import {
  organizationPath,
  organizationTabPath,
  roleBadgeLabel,
  roleLabel,
} from './organization';

const ID = '0198c0de-0000-7000-8000-000000000010';

describe('roleLabel', () => {
  it.each([
    ['owner', 'proprietário'],
    ['admin', 'administrador'],
    ['member', 'membro'],
  ] as const)('names the role %s %s', (role, label) => {
    expect(roleLabel(role)).toBe(label);
  });
});

describe('roleBadgeLabel', () => {
  it.each([
    ['owner', 'Proprietário'],
    ['admin', 'Administrador'],
    ['member', 'Membro'],
  ] as const)('names the role %s %s', (role, label) => {
    expect(roleBadgeLabel(role)).toBe(label);
  });
});

describe('organizationTabPath', () => {
  it.each([
    ['general', `/organizations/${ID}`],
    ['members', `/organizations/${ID}/members`],
    ['invitations', `/organizations/${ID}/invitations`],
    ['danger', `/organizations/${ID}/danger`],
  ] as const)('leads to the tab %s', (tab, path) => {
    expect(organizationTabPath(ID, tab)).toBe(path);
  });

  it('carries the query', () => {
    expect(organizationTabPath(ID, 'members', { remove: 'x y' })).toBe(
      `/organizations/${ID}/members?remove=x+y`,
    );
  });

  it('encodes the id', () => {
    expect(organizationTabPath('a/b', 'danger')).toBe(
      '/organizations/a%2Fb/danger',
    );
  });

  it('gives for the tab General the page of the organization', () => {
    expect(organizationTabPath(ID, 'general', { notice: 'n' })).toBe(
      organizationPath(ID, { notice: 'n' }),
    );
  });
});
