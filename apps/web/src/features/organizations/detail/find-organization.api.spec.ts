import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { findOrganization } from './find-organization.api';

describe('findOrganization', () => {
  const fake = useFakeApi();

  it('gives back an organization of the account, with its role', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await findOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: true,
      data: { id: FAKE_ORGANIZATION.id, name: 'Acme', role: 'owner' },
    });
  });

  it('answers 404 for an organization the account is not a member of', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await findOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 400 for an id that is not a UUID', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await findOrganization(api, 'abc');

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: { type: '/problems/validation_error' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await findOrganization(fake.client(), FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await findOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({ ok: false });
  });
});
