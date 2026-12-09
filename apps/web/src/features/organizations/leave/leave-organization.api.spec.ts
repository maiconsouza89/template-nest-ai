import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { leaveOrganization } from './leave-organization.api';

const ANA = 'ana@example.com';
const BIA = 'bia@example.com';

describe('leaveOrganization', () => {
  const fake = useFakeApi();

  const membersOfAcme = async () =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).memberships
      .filter(({ organizationId }) => organizationId === FAKE_ORGANIZATION.id)
      .map(({ email }) => email);

  it('leaves the organization: 204', async () => {
    await fake.addMember(BIA, 'member');
    const api = fake.client(await fake.signIn(BIA));

    const answer = await leaveOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    expect(await membersOfAcme()).toEqual([ANA]);
  });

  it('leaves without a verified email', async () => {
    await fake.addMember(BIA, 'member');
    await fake.drive('POST', '/__auth/unverify', { email: BIA });
    const api = fake.client(await fake.signIn(BIA));

    const answer = await leaveOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: true, status: 204 });
  });

  it('answers 404 organization_not_found to one who is not a member', async () => {
    const api = fake.client(await fake.signIn(BIA));

    const answer = await leaveOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 409 last_owner to the only owner', async () => {
    await fake.addMember(BIA, 'member');
    const api = fake.client(await fake.signIn(ANA));

    const answer = await leaveOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/last_owner' },
    });
    expect(await membersOfAcme()).toContain(ANA);
  });

  it('answers 401 without a session', async () => {
    const answer = await leaveOrganization(fake.client(), FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn(ANA));
    fake.setState('offline');

    const answer = await leaveOrganization(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({ ok: false });
  });
});
