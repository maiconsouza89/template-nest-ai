import { LEFT_ORGANIZATION_NOTICE, leftOrganizationPath } from './navigation';

describe('leftOrganizationPath', () => {
  it('carries the notice and the name of the organization', () => {
    expect(leftOrganizationPath('Acme')).toBe(
      `/organizations?notice=${LEFT_ORGANIZATION_NOTICE}&name=Acme`,
    );
  });

  it('encodes a name that is not a plain word', () => {
    const query = new URLSearchParams(
      leftOrganizationPath('A&B #1?').split('?').slice(1).join('?'),
    );

    expect(query.get('notice')).toBe(LEFT_ORGANIZATION_NOTICE);
    expect(query.get('name')).toBe('A&B #1?');
  });
});
