import { useFakeApi } from '../../../../test/unit-api';
import { removePhoto } from './remove-photo.api';

describe('removePhoto', () => {
  const fake = useFakeApi();

  it('takes the photo away: 204, and the account without one', async () => {
    await fake.setPhoto('ana@example.com', fake.imageUrl('ana'));
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await removePhoto(api);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    const { data } = await api.GET('/api/v1/users/me');
    expect(data?.photoUrl).toBeNull();
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await removePhoto(api);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await removePhoto(fake.client());

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await removePhoto(api)).toEqual({ ok: false });
  });
});
