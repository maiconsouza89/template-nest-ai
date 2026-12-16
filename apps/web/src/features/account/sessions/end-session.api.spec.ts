import { useFakeApi } from '../../../../test/unit-api';
import { endSession } from './end-session.api';
import { readSessions } from './read-sessions.api';

describe('endSession', () => {
  const fake = useFakeApi();

  it('ends a session of another browser of the account', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    const id = await fake.openOtherSession('ana@example.com');

    const answer = await endSession(api, id);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    const sessions = await readSessions(api);
    expect(sessions.ok && sessions.data).toHaveLength(1);
  });

  it('answers 404 session_not_found for one that already ended', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    const id = await fake.openOtherSession('ana@example.com');
    await endSession(api, id);

    const answer = await endSession(api, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/session_not_found' },
    });
  });

  it('answers 401 without a session', async () => {
    const id = await fake.openOtherSession('ana@example.com');

    expect(await endSession(fake.client(), id)).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    const id = await fake.openOtherSession('ana@example.com');
    fake.setState('offline');

    expect(await endSession(api, id)).toEqual({ ok: false });
  });
});
