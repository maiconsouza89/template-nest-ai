import { problemCode } from '@/lib/api/problems';
import { useFakeApi } from '../../../../test/unit-api';
import { setNewPassword } from './set-new-password.api';

describe('setNewPassword', () => {
  const fake = useFakeApi();
  const password = 'senha-nova-da-ana-456';

  it('sets the password of the account of the token of the link', async () => {
    await fake.drive('POST', '/api/v1/auth/password/forgot', {
      email: 'ana@example.com',
    });
    const token = await fake.lastToken('password-reset', 'ana@example.com');

    expect(
      await setNewPassword(fake.client(), { token, password }),
    ).toMatchObject({ ok: true, data: { passwordReset: true } });
  });

  it.each([
    [
      'a token the API does not take',
      { token: 'not-a-token', password },
      422,
      'invalid_password_reset_token',
    ],
    [
      'a short password',
      { token: 'a-token', password: 'curta' },
      400,
      'validation_error',
    ],
  ])('gives back the refusal of %s', async (_case, reset, status, code) => {
    const answer = await setNewPassword(fake.client(), reset);

    expect(answer).toMatchObject({ ok: false, status });
    expect(!answer.ok && problemCode(answer.problem)).toBe(code);
  });

  it('gives back no status when the API does not answer', async () => {
    fake.setState('offline');

    expect(
      await setNewPassword(fake.client(), { token: 'a-token', password }),
    ).toEqual({ ok: false });
  });
});
