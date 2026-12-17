import { useFakeApi } from '../../../../test/unit-api';
import { changePassword } from './change-password.api';

const PASSWORD = 'senha-da-ana-123';
const NEW_PASSWORD = 'uma-senha-nova-da-ana';

describe('changePassword', () => {
  const fake = useFakeApi();

  it('gives back the new session of the account, and the old token stops', async () => {
    const token = await fake.signIn('ana@example.com');

    const answer = await changePassword(fake.client(token), {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    });

    expect(answer).toMatchObject({ ok: true, status: 204 });
    const session = answer.ok ? answer.data : undefined;
    expect(session?.token).toMatch(/^[\w-]+$/);
    expect(session?.token).not.toBe(token);
    expect(session?.maxAge).toBeGreaterThan(0);
    const { response } = await fake.client(token).GET('/api/v1/users/me');
    expect(response.status).toBe(401);
  });

  it('answers 422 invalid_password for another current password', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await changePassword(api, {
      currentPassword: 'nao-e-a-senha',
      newPassword: NEW_PASSWORD,
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 422,
      problem: { type: '/problems/invalid_password' },
    });
  });

  it('answers 400 on the new password for one out of the rule', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await changePassword(api, {
      currentPassword: PASSWORD,
      newPassword: 'curta',
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: { errors: [{ path: 'newPassword' }] },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await changePassword(fake.client(), {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    });

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await changePassword(api, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    });

    expect(answer).toEqual({ ok: false });
  });
});
