import {
  activeOrganizationOf,
  organizationToKeep,
} from './active-organization-choice';

const ACME = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  logoUrl: null,
  role: 'owner' as const,
};
const GLOBEX = {
  id: '0198c0de-0000-7000-8000-0000000000a1',
  name: 'Globex',
  logoUrl: null,
  role: 'member' as const,
};
const OTHER = '0198c0de-0000-7000-8000-00000000dead';

describe('activeOrganizationOf', () => {
  it('is the organization of the cookie, among several', () => {
    expect(activeOrganizationOf([ACME, GLOBEX], GLOBEX.id)).toEqual({
      status: 'active',
      organization: GLOBEX,
      organizations: [ACME, GLOBEX],
    });
  });

  it('is the only organization, without a cookie', () => {
    expect(activeOrganizationOf([ACME], undefined)).toEqual({
      status: 'active',
      organization: ACME,
      organizations: [ACME],
    });
  });

  it('is the only organization, with the cookie of another', () => {
    expect(activeOrganizationOf([ACME], OTHER)).toEqual({
      status: 'active',
      organization: ACME,
      organizations: [ACME],
    });
  });

  it('has to be chosen among several, without a cookie', () => {
    expect(activeOrganizationOf([ACME, GLOBEX], undefined)).toEqual({
      status: 'choose',
      organizations: [ACME, GLOBEX],
    });
  });

  it.each([OTHER, 'not-an-id', ''])(
    'has to be chosen among several, with the cookie %j',
    (cookieId) => {
      expect(activeOrganizationOf([ACME, GLOBEX], cookieId)).toEqual({
        status: 'choose',
        organizations: [ACME, GLOBEX],
      });
    },
  );

  it('is none without an organization, whatever the cookie', () => {
    expect(activeOrganizationOf([], undefined)).toEqual({ status: 'none' });
    expect(activeOrganizationOf([], ACME.id)).toEqual({ status: 'none' });
  });
});

describe('organizationToKeep', () => {
  it('keeps the preferred one the account is a member of', () => {
    expect(organizationToKeep([ACME, GLOBEX], GLOBEX.id, ACME.id)).toBe(
      GLOBEX.id,
    );
  });

  it('keeps the current one when the preferred is not of the account', () => {
    expect(organizationToKeep([ACME, GLOBEX], OTHER, ACME.id)).toBe(ACME.id);
  });

  it('keeps the current one that is still of the account', () => {
    expect(organizationToKeep([ACME, GLOBEX], undefined, GLOBEX.id)).toBe(
      GLOBEX.id,
    );
  });

  it('keeps the only one, with no current one or one that is gone', () => {
    expect(organizationToKeep([ACME], undefined, undefined)).toBe(ACME.id);
    expect(organizationToKeep([ACME], undefined, GLOBEX.id)).toBe(ACME.id);
    expect(organizationToKeep([ACME], OTHER, GLOBEX.id)).toBe(ACME.id);
  });

  it('keeps none among several, with no current one or one that is gone', () => {
    expect(organizationToKeep([ACME, GLOBEX], undefined, undefined)).toBe(
      undefined,
    );
    expect(organizationToKeep([ACME, GLOBEX], undefined, OTHER)).toBe(
      undefined,
    );
  });

  it('keeps none without an organization', () => {
    expect(organizationToKeep([], ACME.id, ACME.id)).toBe(undefined);
    expect(organizationToKeep([], undefined, undefined)).toBe(undefined);
  });
});
