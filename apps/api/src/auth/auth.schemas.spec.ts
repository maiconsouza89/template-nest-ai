import { registerSchema } from './auth.schemas.js';

describe('registerSchema', () => {
  const credentials = {
    email: 'ana@example.com',
    password: 'correct horse battery',
  };

  it('takes the account with an organization', () => {
    expect(
      registerSchema.parse({ ...credentials, organizationName: ' Acme ' }),
    ).toEqual({ ...credentials, organizationName: 'Acme' });
  });

  it('takes the account with an invitation', () => {
    expect(
      registerSchema.parse({ ...credentials, invitationToken: 'token' }),
    ).toEqual({ ...credentials, invitationToken: 'token' });
  });

  it.each([
    ['both', { organizationName: 'Acme', invitationToken: 'token' }],
    ['neither', {}],
  ])('refuses %s', (_, rest) => {
    expect(registerSchema.safeParse({ ...credentials, ...rest }).success).toBe(
      false,
    );
  });
});
