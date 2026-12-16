import { problemCode } from '@/lib/api/problems';
import { useFakeApi } from '../../../../test/unit-api';
import { confirmEmail } from './confirm-email.api';

describe('confirmEmail', () => {
  const fake = useFakeApi();

  it('confirms the email of the token of the link', async () => {
    await fake.drive('POST', '/api/v1/auth/register', {
      name: 'Carla Dias',
      email: 'carla@example.com',
      password: 'senha-da-carla-123',
      organizationName: 'Carla Ltda',
    });
    const token = await fake.lastToken(
      'email-verification',
      'carla@example.com',
    );

    expect(await confirmEmail(fake.client(), token)).toMatchObject({
      ok: true,
      data: { emailVerified: true },
    });
  });

  it('gives back the 422 of a token the API does not take', async () => {
    const answer = await confirmEmail(fake.client(), 'not-a-token');

    expect(answer).toMatchObject({ ok: false, status: 422 });
    expect(!answer.ok && problemCode(answer.problem)).toBe(
      'invalid_email_verification_token',
    );
  });

  it('gives back no status when the API does not answer', async () => {
    fake.setState('offline');

    expect(await confirmEmail(fake.client(), 'a-token')).toEqual({ ok: false });
  });
});
