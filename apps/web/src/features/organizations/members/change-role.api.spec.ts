import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { changeRole } from './change-role.api';

const ANA = 'ana@example.com';
const BIA = 'bia@example.com';

describe('changeRole', () => {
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

  const roleInAcme = async (email: string) =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).memberships.find(
      (membership) =>
        membership.organizationId === FAKE_ORGANIZATION.id &&
        membership.email === email,
    )?.role;

  it('changes the role of the member: 200 with the member', async () => {
    await fake.addMember(BIA, 'member');
    const bia = await userIdOf(BIA);
    const api = fake.client(await fake.signIn(ANA));

    const answer = await changeRole(api, FAKE_ORGANIZATION.id, bia, 'admin');

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: { userId: bia, email: BIA, role: 'admin' },
    });
    expect(await roleInAcme(BIA)).toBe('admin');
  });

  it('answers 403 forbidden to one who is not an owner', async () => {
    await fake.addMember(BIA, 'admin');
    const ana = await userIdOf(ANA);
    const api = fake.client(await fake.signIn(BIA));

    const answer = await changeRole(api, FAKE_ORGANIZATION.id, ana, 'member');

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
    expect(await roleInAcme(ANA)).toBe('owner');
  });

  it('answers 403 email_unverified to an account not verified', async () => {
    await fake.addMember(BIA, 'member');
    const bia = await userIdOf(BIA);
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await changeRole(api, FAKE_ORGANIZATION.id, bia, 'admin');

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
    expect(await roleInAcme(BIA)).toBe('member');
  });

  it('answers 404 member_not_found for one who is not a member', async () => {
    const api = fake.client(await fake.signIn(ANA));

    const answer = await changeRole(
      api,
      FAKE_ORGANIZATION.id,
      '0198c0de-0000-7000-8000-0000000000ff',
      'admin',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/member_not_found' },
    });
  });

  it('answers 409 last_owner when the only owner steps down', async () => {
    const ana = await userIdOf(ANA);
    const api = fake.client(await fake.signIn(ANA));

    const answer = await changeRole(api, FAKE_ORGANIZATION.id, ana, 'admin');

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/last_owner' },
    });
    expect(await roleInAcme(ANA)).toBe('owner');
  });

  it('answers 401 without a session', async () => {
    const answer = await changeRole(
      fake.client(),
      FAKE_ORGANIZATION.id,
      '0198c0de-0000-7000-8000-000000000002',
      'admin',
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn(ANA));
    fake.setState('offline');

    const answer = await changeRole(
      api,
      FAKE_ORGANIZATION.id,
      '0198c0de-0000-7000-8000-000000000002',
      'admin',
    );

    expect(answer).toEqual({ ok: false });
  });
});
