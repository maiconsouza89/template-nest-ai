import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { renameOrganization } from './rename-organization.api';

describe('renameOrganization', () => {
  const fake = useFakeApi();

  it('gives back the organization renamed, with the role of the account', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'Acme Brasil',
    );

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: { id: FAKE_ORGANIZATION.id, name: 'Acme Brasil', role: 'owner' },
    });
  });

  it.each([
    ['empty after the trim', '   '],
    ['longer than 100 characters', 'a'.repeat(101)],
  ])('answers 400 on the name for a name %s', async (_, name) => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameOrganization(api, FAKE_ORGANIZATION.id, name);

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: {
        type: '/problems/validation_error',
        errors: [{ path: 'name' }],
      },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'Acme Brasil',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 403 forbidden for a member', async () => {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Globex',
      members: [
        { email: 'ana@example.com', role: 'owner' },
        { email: 'bia@example.com', role: 'member' },
      ],
    })) as { id: string };
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await renameOrganization(api, id, 'Globex Brasil');

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 404 for an organization the account is not a member of', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'Acme Brasil',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await renameOrganization(
      fake.client(),
      FAKE_ORGANIZATION.id,
      'Acme Brasil',
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'Acme Brasil',
    );

    expect(answer).toEqual({ ok: false });
  });
});
