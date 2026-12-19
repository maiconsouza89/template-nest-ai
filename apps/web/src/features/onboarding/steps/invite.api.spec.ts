import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { inviteMember } from './invite.api';

describe('inviteMember', () => {
  const fake = useFakeApi();

  it('gives back the invitation, as the role chosen', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'bruno@acme.com.br',
      'admin',
    );

    expect(answer).toMatchObject({
      ok: true,
      status: 201,
      data: { email: 'bruno@acme.com.br', role: 'admin' },
    });
  });

  it('answers 400 on the email for one that is not', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'carla@',
      'member',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: { type: '/problems/validation_error' },
    });
  });

  it('answers 409 already_member for the email of a member', async () => {
    await fake.addMember('bia@example.com', 'member');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'bia@example.com',
      'member',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/already_member' },
    });
  });

  it('answers 403 forbidden for a member', async () => {
    await fake.addMember('bia@example.com', 'member');
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'bruno@acme.com.br',
      'member',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 503 email_delivery_failed when the email fails', async () => {
    await fake.drive('POST', '/__invitations/fail-next');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await inviteMember(
      api,
      FAKE_ORGANIZATION.id,
      'bruno@acme.com.br',
      'member',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 503,
      problem: { type: '/problems/email_delivery_failed' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await inviteMember(
      fake.client(),
      FAKE_ORGANIZATION.id,
      'bruno@acme.com.br',
      'member',
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });
});
