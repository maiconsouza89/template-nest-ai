import { problemCode } from '@/lib/api/problems';
import { useFakeApi } from '../../../../test/unit-api';
import { requestEmailVerification } from './request-email-verification.api';

describe('requestEmailVerification', () => {
  const fake = useFakeApi();

  it('sends another link to the email of the account', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    expect(await requestEmailVerification(api)).toMatchObject({
      ok: true,
      status: 202,
    });
    await expect(
      fake.lastToken('email-verification', 'ana@example.com'),
    ).resolves.toEqual(expect.any(String));
  });

  it('gives back the 401 of an access token the API does not take', async () => {
    expect(
      await requestEmailVerification(fake.client('expired')),
    ).toMatchObject({ ok: false, status: 401 });
  });

  it('gives back the 429 of the limit of links', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    for (let sent = 0; sent < 3; sent += 1) await requestEmailVerification(api);

    const answer = await requestEmailVerification(api);

    expect(answer).toMatchObject({ ok: false, status: 429 });
    expect(!answer.ok && problemCode(answer.problem)).toBe('too_many_requests');
  });

  it('gives back no status when the API does not answer', async () => {
    fake.setState('offline');

    expect(await requestEmailVerification(fake.client('a-token'))).toEqual({
      ok: false,
    });
  });
});
