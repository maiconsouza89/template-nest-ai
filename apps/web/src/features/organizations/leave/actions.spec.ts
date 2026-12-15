import { redirect } from 'next/navigation';
import { actionRefusedPath, leftOrganizationPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { leaveOrganizationAction } from './actions';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/active-organization', () => ({
  syncActiveOrganization: vi.fn(),
}));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

const leaveForm = () => {
  const form = new FormData();
  form.set('organizationId', FAKE_ORGANIZATION.id);
  form.set('name', 'Acme');
  return form;
};

describe('leaveOrganizationAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(syncActiveOrganization).mockReset();
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  it('goes to the list telling it left, when it was no longer a member', async () => {
    // bia is not a member of Acme: she left it from another tab.
    const api = fake.client(await fake.signIn('bia@example.com'));
    vi.mocked(getAuthenticatedApi).mockResolvedValue(api);

    await expect(leaveOrganizationAction(leaveForm())).rejects.toBe(REDIRECTED);

    // It may have been the active one.
    expect(syncActiveOrganization).toHaveBeenCalledWith();
    expect(redirect).toHaveBeenCalledWith(leftOrganizationPath('Acme'));
  });

  it('goes back to the page with the refusal of the last owner', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    vi.mocked(getAuthenticatedApi).mockResolvedValue(api);

    await expect(leaveOrganizationAction(leaveForm())).rejects.toBe(REDIRECTED);

    expect(syncActiveOrganization).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(FAKE_ORGANIZATION.id, 'danger', 'last_owner'),
    );
  });
});
