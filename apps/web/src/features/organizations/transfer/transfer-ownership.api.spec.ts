import type { ApiClient } from '@/lib/api/client';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { transferOwnership } from './transfer-ownership.api';

const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const CAIO = 'caio@example.com';
const ACME = FAKE_ORGANIZATION.id;

describe('transferOwnership', () => {
  const fake = useFakeApi();

  /** The `userId` of the member of `email` of Acme, as `api` reads it. */
  async function userIdOf(api: ApiClient, email: string) {
    const { data } = await api.GET(
      '/api/v1/organizations/{organizationId}/members',
      { params: { path: { organizationId: ACME }, query: { limit: 100 } } },
    );
    const member = data?.items.find((each) => each.email === email);
    if (!member) throw new Error(`${email} is not a member of Acme.`);
    return member.userId;
  }

  const rolesOfAcme = async () =>
    Object.fromEntries(
      ((await fake.drive('GET', '/__auth')) as FakeAuthReport).memberships
        .filter(({ organizationId }) => organizationId === ACME)
        .map(({ email, role }) => [email, role]),
    );

  it('CA-27: transfers the ownership, the caller an admin: 200', async () => {
    await fake.addMember(CAIO, 'admin');
    const api = fake.client(await fake.signIn(ANA));

    const answer = await transferOwnership(
      api,
      ACME,
      await userIdOf(api, CAIO),
    );

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: { id: ACME, role: 'admin' },
    });
    expect(await rolesOfAcme()).toMatchObject({
      [ANA]: 'admin',
      [CAIO]: 'owner',
    });
  });

  it('answers 403 forbidden to an admin', async () => {
    await fake.addMember(BIA, 'admin');
    await fake.addMember(CAIO, 'member');
    const api = fake.client(await fake.signIn(BIA));

    const answer = await transferOwnership(
      api,
      ACME,
      await userIdOf(api, CAIO),
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 403 email_unverified without a verified email', async () => {
    await fake.addMember(CAIO, 'admin');
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await transferOwnership(
      api,
      ACME,
      await userIdOf(api, CAIO),
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 404 member_not_found for one who left', async () => {
    await fake.addMember(CAIO, 'admin');
    const api = fake.client(await fake.signIn(ANA));
    const caio = await userIdOf(api, CAIO);
    await fake.drive('DELETE', `/__organizations/${ACME}/members`, {
      email: CAIO,
    });

    const answer = await transferOwnership(api, ACME, caio);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/member_not_found' },
    });
  });

  it('answers 409 already_owner for an owner', async () => {
    await fake.addMember(BIA, 'owner');
    const api = fake.client(await fake.signIn(ANA));

    const answer = await transferOwnership(api, ACME, await userIdOf(api, BIA));

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/already_owner' },
    });
  });

  it('answers 401 without a session', async () => {
    await fake.addMember(CAIO, 'admin');
    const caio = await userIdOf(fake.client(await fake.signIn(ANA)), CAIO);

    const answer = await transferOwnership(fake.client(), ACME, caio);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    await fake.addMember(CAIO, 'admin');
    const api = fake.client(await fake.signIn(ANA));
    const caio = await userIdOf(api, CAIO);
    fake.setState('offline');

    const answer = await transferOwnership(api, ACME, caio);

    expect(answer).toEqual({ ok: false });
  });
});
