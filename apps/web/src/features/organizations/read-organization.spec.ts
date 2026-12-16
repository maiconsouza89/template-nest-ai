import { getAuthenticatedApi } from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { readOrganization } from './read-organization';

vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
}));

describe('readOrganization', () => {
  const fake = useFakeApi();

  const signedInAs = async (email: 'ana@example.com' | 'bia@example.com') =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn(email)));

  it('finds the organization, with the role of the account', async () => {
    await signedInAs('ana@example.com');

    expect(await readOrganization(FAKE_ORGANIZATION.id)).toMatchObject({
      status: 'found',
      organization: { id: FAKE_ORGANIZATION.id, name: 'Acme', role: 'owner' },
    });
  });

  it.each([
    ['of which the account is not a member', FAKE_ORGANIZATION.id],
    ['that does not exist', '0198c0de-0000-7000-8000-0000000000ff'],
    ['of an id that is not a UUID', 'abc'],
  ])('does not find an organization %s', async (_, id) => {
    await signedInAs('bia@example.com');

    expect(await readOrganization(id)).toEqual({ status: 'not-found' });
  });

  it('is signed out without a session', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    expect(await readOrganization(FAKE_ORGANIZATION.id)).toEqual({
      status: 'signed-out',
    });
  });

  it('is signed out with a session the API refused', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    expect(await readOrganization(FAKE_ORGANIZATION.id)).toEqual({
      status: 'signed-out',
    });
  });

  it('is unavailable when the API does not answer', async () => {
    await signedInAs('ana@example.com');
    fake.setState('offline');

    expect(await readOrganization(FAKE_ORGANIZATION.id)).toEqual({
      status: 'unavailable',
    });
  });
});
