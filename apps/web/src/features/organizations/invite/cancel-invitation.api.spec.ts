import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { cancelInvitation } from './cancel-invitation.api';
import { listInvitations } from './list-invitations.api';

const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const CARLA = 'carla@example.com';
const MISSING = '0198c0de-0000-7000-8000-0000000000ff';

describe('cancelInvitation', () => {
  const fake = useFakeApi();

  /** Has ana invite carla to Acme: the id of the invitation. */
  const inviteCarla = async () =>
    (
      (await fake.drive('POST', '/__invitations', { email: CARLA })) as {
        id: string;
      }
    ).id;

  /** The emails of the pending invitations of Acme, as ana reads them. */
  const pendingOfAcme = async () => {
    const api = fake.client(await fake.signIn(ANA));
    const answer = await listInvitations(api, FAKE_ORGANIZATION.id);
    return answer.ok ? answer.data.items.map(({ email }) => email) : [];
  };

  it('cancels the invitation: 204', async () => {
    const id = await inviteCarla();
    const api = fake.client(await fake.signIn(ANA));

    const answer = await cancelInvitation(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    expect(await pendingOfAcme()).toEqual([]);
  });

  it('answers 404 invitation_not_found for one that is not pending', async () => {
    const api = fake.client(await fake.signIn(ANA));

    const answer = await cancelInvitation(api, FAKE_ORGANIZATION.id, MISSING);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/invitation_not_found' },
    });
  });

  it('answers 403 forbidden to a member', async () => {
    const id = await inviteCarla();
    await fake.addMember(BIA, 'member');
    const api = fake.client(await fake.signIn(BIA));

    const answer = await cancelInvitation(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
    expect(await pendingOfAcme()).toEqual([CARLA]);
  });

  it('answers 403 email_unverified to an account not verified', async () => {
    const id = await inviteCarla();
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await cancelInvitation(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await cancelInvitation(
      fake.client(),
      FAKE_ORGANIZATION.id,
      MISSING,
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn(ANA));
    fake.setState('offline');

    const answer = await cancelInvitation(api, FAKE_ORGANIZATION.id, MISSING);

    expect(answer).toEqual({ ok: false });
  });
});
