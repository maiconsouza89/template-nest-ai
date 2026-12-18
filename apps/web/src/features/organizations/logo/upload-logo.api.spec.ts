import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { uploadLogo } from './upload-logo.api';

const ACME = FAKE_ORGANIZATION.id;
const image = () =>
  new Blob([new Uint8Array([1, 2, 3])], { type: 'image/webp' });

describe('uploadLogo', () => {
  const fake = useFakeApi();

  it('gives back the organization, with the URL of the new logo and the role of the account', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await uploadLogo(api, ACME, image());

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: { id: ACME, name: 'Acme', role: 'owner' },
    });
    expect(answer.ok && answer.data.logoUrl).toMatch(/\/__images\/.+\.webp$/);
  });

  it.each([
    [422, 'invalid_image'],
    [503, 'storage_unavailable'],
  ])('answers %i %s', async (status, code) => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    await fake.drive('POST', '/__uploads/next', { status });

    const answer = await uploadLogo(api, ACME, image());

    expect(answer).toMatchObject({
      ok: false,
      status,
      problem: { type: `/problems/${code}` },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await uploadLogo(api, ACME, image());

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 403 forbidden for a member', async () => {
    await fake.addMember('bia@example.com', 'member');
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await uploadLogo(api, ACME, image());

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 404 for an organization the account is not a member of', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await uploadLogo(api, ACME, image());

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await uploadLogo(fake.client(), ACME, image());

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await uploadLogo(api, ACME, image())).toEqual({ ok: false });
  });
});
