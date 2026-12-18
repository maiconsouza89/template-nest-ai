import { useFakeApi } from '../../../../test/unit-api';
import { uploadPhoto } from './upload-photo.api';

const image = () =>
  new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' });

describe('uploadPhoto', () => {
  const fake = useFakeApi();

  it('gives back the account, with the URL of the new photo', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await uploadPhoto(api, image());

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: { email: 'ana@example.com' },
    });
    expect(answer.ok && answer.data.photoUrl).toMatch(/\/__images\/.+\.webp$/);
  });

  it.each([
    [422, 'invalid_image'],
    [503, 'storage_unavailable'],
  ])('answers %i %s', async (status, code) => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    await fake.drive('POST', '/__uploads/next', { status });

    const answer = await uploadPhoto(api, image());

    expect(answer).toMatchObject({
      ok: false,
      status,
      problem: { type: `/problems/${code}` },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await uploadPhoto(api, image());

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await uploadPhoto(fake.client(), image());

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await uploadPhoto(api, image());

    expect(answer).toEqual({ ok: false });
  });
});
