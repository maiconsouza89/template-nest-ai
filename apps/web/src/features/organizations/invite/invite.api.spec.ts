import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { inviteMember } from './invite.api';
import { listInvitations } from './list-invitations.api';

describe('inviteMember', () => {
  const fake = useFakeApi();

  /** The emails of the pending invitations of Acme, read by ana. */
  async function invitedToAcme(): Promise<string[]> {
    const api = fake.client(await fake.signIn('ana@example.com'));
    const answer = await listInvitations(api, FAKE_ORGANIZATION.id);
    if (!answer.ok) throw new Error('The list failed.');
    return answer.data.items.map((invitation) => invitation.email);
  }

  it('invites the email, which gets the link', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'carla@example.com',
      'admin',
    );

    expect(answer).toMatchObject({
      ok: true,
      status: 201,
      data: { email: 'carla@example.com', role: 'admin' },
    });
    expect(await fake.lastToken('invitation', 'carla@example.com')).toEqual(
      expect.any(String),
    );
    expect(await invitedToAcme()).toEqual(['carla@example.com']);
  });

  it('answers 409 for the email of a member', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'ana@example.com',
      'member',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/already_member' },
    });
  });

  it('answers 503 when the email fails, and keeps no invitation', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    await fake.drive('POST', '/__invitations/fail-next');

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'carla@example.com',
      'member',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 503,
      problem: { type: '/problems/email_delivery_failed' },
    });
    expect(await invitedToAcme()).toEqual([]);
  });

  it('answers 403 to an admin inviting as admin', async () => {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Globex',
      members: [
        { email: 'ana@example.com', role: 'owner' },
        { email: 'bia@example.com', role: 'admin' },
      ],
    })) as { id: string };
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await inviteMember(api, id, 'carla@example.com', 'admin');

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 403 to an account whose email is not verified', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'carla@example.com',
      'member',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await inviteMember(
      fake.client(),
      FAKE_ORGANIZATION.id,
      'carla@example.com',
      'member',
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'carla@example.com',
      'member',
    );

    expect(answer).toEqual({ ok: false });
  });
});
