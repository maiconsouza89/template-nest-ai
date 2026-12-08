import { problemCode } from '@/lib/api/problems';
import { FAKE_ACCOUNTS } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { requestTokens } from './request-tokens.api';

describe('requestTokens', () => {
  const fake = useFakeApi();
  const ana = {
    email: 'ana@example.com',
    password: FAKE_ACCOUNTS['ana@example.com'],
  };

  it('gives back the tokens of the credentials', async () => {
    const answer = await requestTokens(fake.client(), ana);

    expect(answer.ok && answer.data).toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    });
  });

  it('gives back the 401 of a wrong password', async () => {
    const answer = await requestTokens(fake.client(), {
      ...ana,
      password: 'senha-errada-123',
    });

    expect(answer).toMatchObject({ ok: false, status: 401 });
    expect(!answer.ok && problemCode(answer.problem)).toBe(
      'invalid_credentials',
    );
  });

  it('gives back no status when the API does not answer', async () => {
    fake.setState('offline');

    expect(await requestTokens(fake.client(), ana)).toEqual({ ok: false });
  });
});
