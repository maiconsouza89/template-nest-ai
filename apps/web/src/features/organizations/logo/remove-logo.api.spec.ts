import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { removeLogo } from './remove-logo.api';

const ACME = FAKE_ORGANIZATION.id;

describe('removeLogo', () => {
  const fake = useFakeApi();

  it('takes the logo away: 204, and the organization without one', async () => {
    await fake.setLogo('Acme', fake.imageUrl('acme'));
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await removeLogo(api, ACME);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    const { data } = await api.GET('/api/v1/organizations/{organizationId}', {
      params: { path: { organizationId: ACME } },
    });
    expect(data?.logoUrl).toBeNull();
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await removeLogo(api, ACME);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 403 forbidden for a member', async () => {
    await fake.addMember('bia@example.com', 'member');
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await removeLogo(api, ACME);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 404 for an organization the account is not a member of', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await removeLogo(api, ACME);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await removeLogo(fake.client(), ACME);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await removeLogo(api, ACME)).toEqual({ ok: false });
  });
});
