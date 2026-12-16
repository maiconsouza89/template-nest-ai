import { useFakeApi } from '../../../../test/unit-api';
import { renameAccount } from './rename-account.api';

describe('renameAccount', () => {
  const fake = useFakeApi();

  it('gives back the account, named with the name trimmed', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameAccount(api, '  Ana Souza ');

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: { email: 'ana@example.com', name: 'Ana Souza' },
    });
  });

  it.each([
    ['empty after the trim', '   '],
    ['longer than 100 characters', 'a'.repeat(101)],
  ])('answers 400 on the name for a name %s', async (_, name) => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameAccount(api, name);

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: {
        type: '/problems/validation_error',
        errors: [{ path: 'name' }],
      },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await renameAccount(fake.client(), 'Ana Souza');

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await renameAccount(api, 'Ana Souza');

    expect(answer).toEqual({ ok: false });
  });
});
