import { useFakeApi } from '../../../../test/unit-api';
import { readSessions } from './read-sessions.api';

describe('readSessions', () => {
  const fake = useFakeApi();

  it('gives back the sessions of the account, the one of the request first', async () => {
    const token = await fake.signIn('ana@example.com');
    await fake.openOtherSession('ana@example.com', {
      browser: 'Chrome',
      os: 'Windows',
      lastActiveAt: '2026-12-16T12:25:00.000Z',
    });

    const answer = await readSessions(fake.client(token));

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: [
        { current: true, browser: null, os: null },
        {
          current: false,
          browser: 'Chrome',
          os: 'Windows',
          lastActiveAt: '2026-12-16T12:25:00.000Z',
        },
      ],
    });
  });

  it('answers 401 without a session', async () => {
    expect(await readSessions(fake.client())).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await readSessions(api)).toEqual({ ok: false });
  });
});
