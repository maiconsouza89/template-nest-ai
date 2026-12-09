import { problemCode } from '@/lib/api/problems';
import { FAKE_ACCOUNTS, FAKE_SESSION_MAX_AGE } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { openSession } from './sign-in';

describe('openSession', () => {
  const fake = useFakeApi();
  const ana = {
    email: 'ana@example.com',
    password: FAKE_ACCOUNTS['ana@example.com'],
  };

  it('gives back the session the API opened, from its Set-Cookie', async () => {
    const answer = await openSession(fake.client(), ana);

    expect(answer.ok && answer.data).toEqual({
      token: expect.stringMatching(/^[\w-]{43}$/),
      maxAge: FAKE_SESSION_MAX_AGE,
    });
    const token = answer.ok ? answer.data.token : '';
    const me = await fake.client(token).GET('/api/v1/users/me');
    expect(me.data?.email).toBe('ana@example.com');
  });

  it('ends the session the client carried', async () => {
    const before = await fake.signIn('ana@example.com');

    await openSession(fake.client(before), ana);

    const me = await fake.client(before).GET('/api/v1/users/me');
    expect(me.response.status).toBe(401);
  });

  it('gives back the 401 of a wrong password', async () => {
    const answer = await openSession(fake.client(), {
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

    expect(await openSession(fake.client(), ana)).toEqual({ ok: false });
  });
});
