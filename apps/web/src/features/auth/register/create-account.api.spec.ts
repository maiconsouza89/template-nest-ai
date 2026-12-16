import { problemCode } from '@/lib/api/problems';
import { useFakeApi } from '../../../../test/unit-api';
import { createAccount } from './create-account.api';

describe('createAccount', () => {
  const fake = useFakeApi();
  const carla = {
    name: 'Carla Dias',
    email: 'carla@example.com',
    password: 'senha-da-carla-123',
    organizationName: 'Carla Ltda',
  };

  it('creates the account, its email to be verified', async () => {
    const answer = await createAccount(fake.client(), carla);

    expect(answer).toMatchObject({
      ok: true,
      status: 201,
      data: { email: 'carla@example.com', emailVerified: false },
    });
  });

  it('creates the account of an invitation, its email verified', async () => {
    const token = await fake.invite('carla@example.com');

    const answer = await createAccount(fake.client(), {
      name: carla.name,
      email: carla.email,
      password: carla.password,
      invitationToken: token,
    });

    expect(answer).toMatchObject({ ok: true, data: { emailVerified: true } });
  });

  it.each([
    [
      'an email that has an account',
      { email: 'ana@example.com' },
      409,
      'email_already_registered',
    ],
    ['a short password', { password: 'curta' }, 400, 'validation_error'],
  ])('gives back the refusal of %s', async (_case, change, status, code) => {
    const answer = await createAccount(fake.client(), { ...carla, ...change });

    expect(answer).toMatchObject({ ok: false, status });
    expect(!answer.ok && problemCode(answer.problem)).toBe(code);
  });

  it('gives back no status when the API does not answer', async () => {
    fake.setState('offline');

    expect(await createAccount(fake.client(), carla)).toEqual({ ok: false });
  });
});
