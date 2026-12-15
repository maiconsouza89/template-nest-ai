import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { leftOrganizationPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { ORGANIZATION_PROBLEMS } from '../organization-problems';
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

const leave = () => leaveOrganizationAction({ values: undefined }, leaveForm());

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

  const signIn = async (email: 'ana@example.com' | 'bia@example.com') =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn(email)));

  it('CA-25: leaves, and goes to the list telling it left', async () => {
    await fake.addMember('bia@example.com', 'member');
    await signIn('bia@example.com');

    await expect(leave()).rejects.toBe(REDIRECTED);

    // It may have been the active one.
    expect(syncActiveOrganization).toHaveBeenCalledWith();
    expect(redirect).toHaveBeenCalledWith(leftOrganizationPath('Acme'));
  });

  it('goes to the list telling it left, when it was no longer a member', async () => {
    // bia is not a member of Acme: she left it from another tab.
    await signIn('bia@example.com');

    await expect(leave()).rejects.toBe(REDIRECTED);

    expect(syncActiveOrganization).toHaveBeenCalledWith();
    expect(redirect).toHaveBeenCalledWith(leftOrganizationPath('Acme'));
  });

  it('keeps the refusal of the last owner in the dialog', async () => {
    await signIn('ana@example.com');

    await expect(leave()).resolves.toEqual({
      values: undefined,
      formError: ORGANIZATION_PROBLEMS.last_owner,
    });
    expect(syncActiveOrganization).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('keeps the error in the dialog when the API does not answer', async () => {
    await signIn('bia@example.com');
    fake.setState('offline');

    await expect(leave()).resolves.toEqual({
      values: undefined,
      formError: GENERIC_ERROR,
    });
    expect(redirect).not.toHaveBeenCalled();
  });
});
