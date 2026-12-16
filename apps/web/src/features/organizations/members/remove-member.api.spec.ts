import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { removeMember } from './remove-member.api';

const ANA = 'ana@example.com';
const BIA = 'bia@example.com';

describe('removeMember', () => {
  const fake = useFakeApi();

  /** The `userId` of the member of Acme of `email`, as ana reads it. */
  async function userIdOf(email: string): Promise<string> {
    const { data } = await fake
      .client(await fake.signIn(ANA))
      .GET('/api/v1/organizations/{organizationId}/members', {
        params: {
          path: { organizationId: FAKE_ORGANIZATION.id },
          query: { limit: 100 },
        },
      });
    return data!.items.find((member) => member.email === email)!.userId;
  }

  const membersOfAcme = async () =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).memberships
      .filter(({ organizationId }) => organizationId === FAKE_ORGANIZATION.id)
      .map(({ email }) => email);

  it('removes the member: 204', async () => {
    await fake.addMember(BIA, 'member');
    const bia = await userIdOf(BIA);
    const api = fake.client(await fake.signIn(ANA));

    const answer = await removeMember(api, FAKE_ORGANIZATION.id, bia);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    expect(await membersOfAcme()).toEqual([ANA]);
  });

  it('answers 404 member_not_found for one who is not a member', async () => {
    const api = fake.client(await fake.signIn(ANA));

    const answer = await removeMember(
      api,
      FAKE_ORGANIZATION.id,
      '0198c0de-0000-7000-8000-0000000000ff',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/member_not_found' },
    });
  });

  it('answers 403 forbidden to an admin removing an admin', async () => {
    await fake.addMember(BIA, 'admin');
    await fake.addMember('caio@example.com', 'admin');
    const caio = await userIdOf('caio@example.com');
    const api = fake.client(await fake.signIn(BIA));

    const answer = await removeMember(api, FAKE_ORGANIZATION.id, caio);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
    expect(await membersOfAcme()).toContain('caio@example.com');
  });

  it('answers 409 last_owner when removing the only owner', async () => {
    await fake.addMember(BIA, 'owner');
    const ana = await userIdOf(ANA);
    const bia = await userIdOf(BIA);
    const api = fake.client(await fake.signIn(BIA));
    expect(await removeMember(api, FAKE_ORGANIZATION.id, ana)).toMatchObject({
      ok: true,
    });

    const answer = await removeMember(api, FAKE_ORGANIZATION.id, bia);

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/last_owner' },
    });
  });

  it('answers 403 email_unverified to an account not verified', async () => {
    await fake.addMember(BIA, 'member');
    const bia = await userIdOf(BIA);
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await removeMember(api, FAKE_ORGANIZATION.id, bia);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await removeMember(
      fake.client(),
      FAKE_ORGANIZATION.id,
      '0198c0de-0000-7000-8000-000000000002',
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn(ANA));
    fake.setState('offline');

    const answer = await removeMember(
      api,
      FAKE_ORGANIZATION.id,
      '0198c0de-0000-7000-8000-000000000002',
    );

    expect(answer).toEqual({ ok: false });
  });
});
