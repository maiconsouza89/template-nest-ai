import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { deleteOrganization } from './delete-organization.api';

const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const ACME = FAKE_ORGANIZATION.id;

describe('deleteOrganization', () => {
  const fake = useFakeApi();

  it('CA-29: deletes the organization: 204', async () => {
    const api = fake.client(await fake.signIn(ANA));

    const answer = await deleteOrganization(api, ACME);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    const read = await api.GET('/api/v1/organizations/{organizationId}', {
      params: { path: { organizationId: ACME } },
    });
    expect(read.response.status).toBe(404);
  });

  it('answers 403 forbidden to an admin', async () => {
    await fake.addMember(BIA, 'admin');
    const api = fake.client(await fake.signIn(BIA));

    const answer = await deleteOrganization(api, ACME);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 403 email_unverified without a verified email', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await deleteOrganization(api, ACME);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 404 organization_not_found once it is gone', async () => {
    const api = fake.client(await fake.signIn(ANA));
    await deleteOrganization(api, ACME);

    const answer = await deleteOrganization(api, ACME);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await deleteOrganization(fake.client(), ACME);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn(ANA));
    fake.setState('offline');

    const answer = await deleteOrganization(api, ACME);

    expect(answer).toEqual({ ok: false });
  });
});
