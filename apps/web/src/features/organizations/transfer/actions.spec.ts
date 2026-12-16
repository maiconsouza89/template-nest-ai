import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import type { ApiClient } from '@/lib/api/client';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { actionRefusedPath, ownershipTransferredPath } from '@/lib/navigation';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { ORGANIZATION_PROBLEMS } from '../organization-problems';
import { transferOwnershipAction } from './actions';
import { candidateEmailField } from './transfer-form';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

const ACME = FAKE_ORGANIZATION.id;
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const CAIO = 'caio@example.com';

describe('transferOwnershipAction', () => {
  const fake = useFakeApi();
  let api: ApiClient;

  beforeEach(async () => {
    vi.mocked(refresh).mockReset();
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    await fake.addMember(CAIO, 'admin');
  });

  const signIn = async (email: typeof ANA | typeof BIA) => {
    api = fake.client(await fake.signIn(email));
    vi.mocked(getAuthenticatedApi).mockResolvedValue(api);
  };

  /** The `userId` of the member of `email` of Acme. */
  async function userIdOf(email: string) {
    const reader = fake.client(await fake.signIn(ANA));
    const { data } = await reader.GET(
      '/api/v1/organizations/{organizationId}/members',
      { params: { path: { organizationId: ACME }, query: { limit: 100 } } },
    );
    return data!.items.find((each) => each.email === email)!.userId;
  }

  /** The form of the dialog, with `email` chosen. */
  async function transferTo(email: string) {
    const userId = await userIdOf(email);
    const form = new FormData();
    form.set('organizationId', ACME);
    form.set('userId', userId);
    form.set(candidateEmailField(userId), email);
    return transferOwnershipAction({ values: undefined }, form);
  }

  it('CA-27: transfers, and goes back to the tab with the notice', async () => {
    await signIn(ANA);

    await expect(transferTo(CAIO)).rejects.toBe(REDIRECTED);

    // The role of the account changed: the area renders again.
    expect(refresh).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(ownershipTransferredPath(ACME, CAIO));
  });

  it('goes to the tab General when the role changed', async () => {
    await fake.addMember(BIA, 'admin');
    await signIn(BIA);

    await expect(transferTo(CAIO)).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(ACME, 'general', 'forbidden'),
    );
  });

  it('goes back to the tab when the member left', async () => {
    await signIn(ANA);
    const userId = await userIdOf(CAIO);
    await fake.drive('DELETE', `/__organizations/${ACME}/members`, {
      email: CAIO,
    });
    const form = new FormData();
    form.set('organizationId', ACME);
    form.set('userId', userId);
    form.set(candidateEmailField(userId), CAIO);

    await expect(
      transferOwnershipAction({ values: undefined }, form),
    ).rejects.toBe(REDIRECTED);

    expect(refresh).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(ACME, 'danger', 'member_not_found', CAIO),
    );
  });

  it('goes back to the tab when the member became an owner', async () => {
    await fake.addMember(BIA, 'owner');
    await signIn(ANA);

    await expect(transferTo(BIA)).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(ACME, 'danger', 'already_owner', BIA),
    );
  });

  it('keeps the refusal of an unverified email in the dialog', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    await signIn(ANA);

    await expect(transferTo(CAIO)).resolves.toEqual({
      values: undefined,
      formError: ORGANIZATION_PROBLEMS.email_unverified,
      unverified: true,
    });
    expect(redirect).not.toHaveBeenCalled();
  });

  it('keeps the error in the dialog when the API does not answer', async () => {
    await signIn(ANA);
    const userId = await userIdOf(CAIO);
    fake.setState('offline');
    const form = new FormData();
    form.set('organizationId', ACME);
    form.set('userId', userId);

    await expect(
      transferOwnershipAction({ values: undefined }, form),
    ).resolves.toEqual({ values: undefined, formError: GENERIC_ERROR });
    expect(redirect).not.toHaveBeenCalled();
  });
});
