import { redirect } from 'next/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { loadMoreOrganizationsAction } from './actions';

vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: a redirect, or ending the session, ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

describe('loadMoreOrganizationsAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
  });

  const signInAna = async () =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn('ana@example.com')));

  it('gives back the page after the cursor', async () => {
    const { id: globex } = (await fake.drive('POST', '/__organizations', {
      name: 'Globex',
      members: [{ email: 'ana@example.com', role: 'member' }],
    })) as { id: string };
    await signInAna();

    expect(await loadMoreOrganizationsAction(FAKE_ORGANIZATION.id)).toEqual({
      ok: true,
      items: [
        expect.objectContaining({
          id: globex,
          name: 'Globex',
          role: 'member',
          memberCount: 1,
        }),
      ],
      nextCursor: null,
    });
  });

  it.each([[''], [undefined], [42]])(
    'refuses the cursor %s, with no call',
    async (cursor) => {
      await signInAna();

      expect(
        await loadMoreOrganizationsAction(cursor as unknown as string),
      ).toEqual({ ok: false });
      expect(getAuthenticatedApi).not.toHaveBeenCalled();
    },
  );

  it('tells it could not read the page when the API does not answer', async () => {
    await signInAna();
    fake.setState('offline');

    expect(await loadMoreOrganizationsAction(FAKE_ORGANIZATION.id)).toEqual({
      ok: false,
    });
  });

  it('goes to the login without a session, back to the list', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    await expect(
      loadMoreOrganizationsAction(FAKE_ORGANIZATION.id),
    ).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith('/login?next=%2Forganizations');
  });

  it('ends the session the API refused, back to the list', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await expect(
      loadMoreOrganizationsAction(FAKE_ORGANIZATION.id),
    ).rejects.toBe(REDIRECTED);

    expect(endRefusedSession).toHaveBeenCalledWith('/organizations');
  });
});
