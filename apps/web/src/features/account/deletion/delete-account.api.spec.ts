import { problemCode } from '@/lib/api/problems';
import { useFakeApi } from '../../../../test/unit-api';
import { deleteAccount } from './delete-account.api';

const PASSWORD = 'senha-da-ana-123';

describe('deleteAccount', () => {
  const fake = useFakeApi();

  it('deletes the account with its password', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    expect(await deleteAccount(api, { password: PASSWORD })).toMatchObject({
      ok: true,
      status: 204,
    });
    expect(
      await fake.drive('POST', '/api/v1/auth/login', {
        email: 'ana@example.com',
        password: PASSWORD,
      }),
    ).toMatchObject({ status: 401 });
  });

  it('answers 422 invalid_password for another password', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await deleteAccount(api, { password: 'outra-senha' });

    expect(answer).toMatchObject({ ok: false, status: 422 });
    expect(!answer.ok && problemCode(answer.problem)).toBe('invalid_password');
  });

  it('answers 409 sole_owner while an organization blocks it', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    await fake.addMember('bia@example.com', 'member');

    const answer = await deleteAccount(api, { password: PASSWORD });

    expect(answer).toMatchObject({ ok: false, status: 409 });
    expect(!answer.ok && problemCode(answer.problem)).toBe('sole_owner');
  });

  it('answers 401 without a session', async () => {
    expect(
      await deleteAccount(fake.client(), { password: PASSWORD }),
    ).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await deleteAccount(api, { password: PASSWORD })).toEqual({
      ok: false,
    });
  });
});
