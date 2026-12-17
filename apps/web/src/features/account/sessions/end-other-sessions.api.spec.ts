import { useFakeApi } from '../../../../test/unit-api';
import { endOtherSessions } from './end-other-sessions.api';
import { readSessions } from './read-sessions.api';

describe('endOtherSessions', () => {
  const fake = useFakeApi();

  it('ends every session of the account but the one of the request', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    for (let i = 0; i < 2; i++) {
      await fake.openOtherSession('ana@example.com');
    }

    const answer = await endOtherSessions(api);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    const sessions = await readSessions(api);
    expect(sessions).toMatchObject({ ok: true, data: [{ current: true }] });
  });

  it('answers 401 without a session', async () => {
    expect(await endOtherSessions(fake.client())).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await endOtherSessions(api)).toEqual({ ok: false });
  });
});
