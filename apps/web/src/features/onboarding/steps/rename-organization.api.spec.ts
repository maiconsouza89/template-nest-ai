import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { renameOrganization } from './rename-organization.api';

describe('renameOrganization', () => {
  const fake = useFakeApi();

  it('gives back the organization renamed', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'Acme Ltda',
    );

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: { id: FAKE_ORGANIZATION.id, name: 'Acme Ltda' },
    });
  });

  it('answers 400 on the name for one longer than 100 characters', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'a'.repeat(101),
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: {
        type: '/problems/validation_error',
        errors: [{ path: 'name' }],
      },
    });
  });

  it('answers 403 forbidden for a member', async () => {
    await fake.addMember('bia@example.com', 'member');
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'Acme Ltda',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await renameOrganization(
      api,
      FAKE_ORGANIZATION.id,
      'Acme Ltda',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await renameOrganization(
      fake.client(),
      FAKE_ORGANIZATION.id,
      'Acme Ltda',
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });
});
