import { registerSchema } from './auth.schemas.js';

describe('registerSchema', () => {
  const credentials = {
    name: 'Ana Souza',
    email: 'ana@example.com',
    password: 'correct horse battery',
  };

  it('takes the account with an organization', () => {
    expect(
      registerSchema.parse({ ...credentials, organizationName: ' Acme ' }),
    ).toEqual({ ...credentials, organizationName: 'Acme' });
  });

  it('takes the account without an organization name', () => {
    expect(registerSchema.parse(credentials)).toEqual(credentials);
  });

  it('takes the account with an invitation', () => {
    expect(
      registerSchema.parse({ ...credentials, invitationToken: 'token' }),
    ).toEqual({ ...credentials, invitationToken: 'token' });
  });

  it('trims the name', () => {
    expect(
      registerSchema.parse({ ...credentials, name: '  Ana Souza  ' }),
    ).toMatchObject({ name: 'Ana Souza' });
  });

  it.each([
    ['without a name', { name: undefined }],
    ['with a blank name', { name: '   ' }],
    ['with a name over 100 characters', { name: 'a'.repeat(101) }],
    ['with both forms', { organizationName: 'Acme', invitationToken: 'token' }],
  ])('refuses the account %s', (_, change) => {
    expect(
      registerSchema.safeParse({ ...credentials, ...change }).success,
    ).toBe(false);
  });
});
