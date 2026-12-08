import { problemCode } from '@/lib/api/problems';
import { useFakeApi } from '../../../../test/unit-api';
import { sendResetLink } from './send-reset-link.api';

describe('sendResetLink', () => {
  const fake = useFakeApi();

  it('sends the link to an email that has an account', async () => {
    expect(await sendResetLink(fake.client(), 'ana@example.com')).toMatchObject(
      { ok: true, status: 202 },
    );
    await expect(
      fake.lastToken('password-reset', 'ana@example.com'),
    ).resolves.toEqual(expect.any(String));
  });

  it('answers the same to an email with no account', async () => {
    expect(
      await sendResetLink(fake.client(), 'ninguem@example.com'),
    ).toMatchObject({ ok: true, status: 202 });
  });

  it('gives back the 400 of an empty email', async () => {
    const answer = await sendResetLink(fake.client(), '');

    expect(answer).toMatchObject({ ok: false, status: 400 });
    expect(!answer.ok && problemCode(answer.problem)).toBe('validation_error');
  });

  it('gives back no status when the API does not answer', async () => {
    fake.setState('offline');

    expect(await sendResetLink(fake.client(), 'ana@example.com')).toEqual({
      ok: false,
    });
  });
});
