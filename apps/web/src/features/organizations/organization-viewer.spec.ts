import { fetchUser } from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { viewerIdOf } from './organization-viewer';

vi.mock('next/server', () => ({ connection: vi.fn() }));
vi.mock('@/lib/session/session', () => ({ getSessionToken: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({ fetchUser: vi.fn() }));

const TOKEN = 'token-of-the-session';
const BIA = {
  id: '0198c0de-0000-7000-8000-000000000002',
  email: 'bia@example.com',
};

describe('viewerIdOf', () => {
  beforeEach(() => vi.resetAllMocks());

  it('is null without a session', async () => {
    vi.mocked(getSessionToken).mockResolvedValue(null);

    expect(await viewerIdOf()).toBeNull();
    expect(fetchUser).not.toHaveBeenCalled();
  });

  it('is null with /users/me down', async () => {
    vi.mocked(getSessionToken).mockResolvedValue(TOKEN);
    vi.mocked(fetchUser).mockRejectedValue(new Error('down'));

    expect(await viewerIdOf()).toBeNull();
  });

  it('is null with a session the API refused', async () => {
    vi.mocked(getSessionToken).mockResolvedValue(TOKEN);
    vi.mocked(fetchUser).mockResolvedValue(null);

    expect(await viewerIdOf()).toBeNull();
  });

  it('is the id of the account of the session', async () => {
    vi.mocked(getSessionToken).mockResolvedValue(TOKEN);
    vi.mocked(fetchUser).mockResolvedValue(
      BIA as Awaited<ReturnType<typeof fetchUser>>,
    );

    expect(await viewerIdOf()).toBe(BIA.id);
    expect(fetchUser).toHaveBeenCalledWith(TOKEN);
  });
});
