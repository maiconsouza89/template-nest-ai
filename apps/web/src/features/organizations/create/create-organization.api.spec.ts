import { useFakeApi } from '../../../../test/unit-api';
import { createOrganization } from './create-organization.api';

describe('createOrganization', () => {
  const fake = useFakeApi();

  it('gives back the organization created, with the account as its owner', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createOrganization(api, '  Globex  ');

    expect(answer).toMatchObject({
      ok: true,
      status: 201,
      data: { name: 'Globex', role: 'owner' },
    });
  });

  it('answers 400 on the name for a name of spaces', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createOrganization(api, '   ');

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: {
        type: '/problems/validation_error',
        errors: [{ path: 'name' }],
      },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createOrganization(api, 'Globex');

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 429 too_many_requests over the limit', async () => {
    await fake.drive('POST', '/__organizations/limit');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createOrganization(api, 'Globex');

    expect(answer).toMatchObject({
      ok: false,
      status: 429,
      problem: { type: '/problems/too_many_requests' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await createOrganization(fake.client(), 'Globex');

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });
});
