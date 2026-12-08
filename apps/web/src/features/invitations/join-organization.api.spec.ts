import { problemCode } from '@/lib/api/problems';
import { FAKE_ORGANIZATION } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { joinOrganization } from './join-organization.api';

describe('joinOrganization', () => {
  const fake = useFakeApi();
  it('joins the organization of the invitation', async () => {
    const token = await fake.invite('bia@example.com');
    const api = fake.client(await fake.signIn('bia@example.com'));

    expect(await joinOrganization(api, token)).toMatchObject({
      ok: true,
      data: { id: FAKE_ORGANIZATION.id, role: 'member' },
    });
  });

  it.each([
    [
      'an invitation to another email',
      'carla@example.com',
      403,
      'invitation_email_mismatch',
    ],
    [
      'a token the API does not take',
      undefined,
      422,
      'invalid_invitation_token',
    ],
  ])('gives back the refusal of %s', async (_case, invited, status, code) => {
    const token = invited ? await fake.invite(invited) : 'not-a-token';
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await joinOrganization(api, token);

    expect(answer).toMatchObject({ ok: false, status });
    expect(!answer.ok && problemCode(answer.problem)).toBe(code);
  });

  it('gives back the 401 of an access token the API does not take', async () => {
    expect(
      await joinOrganization(fake.client('expired'), 'a-token'),
    ).toMatchObject({ ok: false, status: 401 });
  });

  it('gives back no status when the API does not answer', async () => {
    fake.setState('offline');

    expect(await joinOrganization(fake.client('a-token'), 'a-token')).toEqual({
      ok: false,
    });
  });
});
