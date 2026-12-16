import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { actionRefusedPath, organizationDeletedPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { ORGANIZATION_PROBLEMS } from '../organization-problems';
import { deleteOrganizationAction } from './actions';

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

const ACME = FAKE_ORGANIZATION.id;
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';

const deleteAcme = () => {
  const form = new FormData();
  form.set('organizationId', ACME);
  form.set('name', 'Acme');
  return deleteOrganizationAction({ values: undefined }, form);
};

describe('deleteOrganizationAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(syncActiveOrganization).mockReset();
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  const signIn = async (email: typeof ANA | typeof BIA) =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn(email)));

  it('CA-29: deletes, syncs the active one and goes to the list with the notice', async () => {
    await signIn(ANA);

    await expect(deleteAcme()).rejects.toBe(REDIRECTED);

    expect(syncActiveOrganization).toHaveBeenCalledWith();
    expect(redirect).toHaveBeenCalledWith(organizationDeletedPath('Acme'));
  });

  it('goes to the list the same when it was gone already', async () => {
    // bia is not a member of Acme: to her it is not found.
    await signIn(BIA);

    await expect(deleteAcme()).rejects.toBe(REDIRECTED);

    expect(syncActiveOrganization).toHaveBeenCalledWith();
    expect(redirect).toHaveBeenCalledWith(organizationDeletedPath('Acme'));
  });

  it('goes to the tab General when the role changed', async () => {
    await fake.addMember(BIA, 'admin');
    await signIn(BIA);

    await expect(deleteAcme()).rejects.toBe(REDIRECTED);

    expect(syncActiveOrganization).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(ACME, 'general', 'forbidden'),
    );
  });

  it('keeps the refusal of an unverified email in the dialog', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    await signIn(ANA);

    await expect(deleteAcme()).resolves.toEqual({
      values: undefined,
      formError: ORGANIZATION_PROBLEMS.email_unverified,
      unverified: true,
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('keeps the error in the dialog when the API does not answer', async () => {
    await signIn(ANA);
    fake.setState('offline');

    await expect(deleteAcme()).resolves.toEqual({
      values: undefined,
      formError: GENERIC_ERROR,
    });
    expect(syncActiveOrganization).not.toHaveBeenCalled();
  });
});
