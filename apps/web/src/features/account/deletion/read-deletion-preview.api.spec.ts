import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { readDeletionPreview } from './read-deletion-preview.api';

describe('readDeletionPreview', () => {
  const fake = useFakeApi();

  it('gives back the organizations that go with the account', async () => {
    const token = await fake.signIn('ana@example.com');

    expect(await readDeletionPreview(fake.client(token))).toEqual({
      ok: true,
      status: 200,
      data: {
        blockingOrganizations: [],
        organizationsToDelete: [FAKE_ORGANIZATION],
      },
    });
  });

  it('gives back the organizations that block it', async () => {
    const token = await fake.signIn('ana@example.com');
    await fake.addMember('bia@example.com', 'member');

    expect(await readDeletionPreview(fake.client(token))).toMatchObject({
      ok: true,
      data: {
        blockingOrganizations: [FAKE_ORGANIZATION],
        organizationsToDelete: [],
      },
    });
  });

  it('answers 401 without a session', async () => {
    expect(await readDeletionPreview(fake.client())).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await readDeletionPreview(api)).toEqual({ ok: false });
  });
});
