import { redirect } from 'next/navigation';
import { actionRefusedPath } from '@/lib/navigation';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { inviteAction } from './actions';
import { INITIAL_INVITE_STATE } from './invite-form-state';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const BIA = 'bia@example.com';

const inviteForm = (email: string) => {
  const form = new FormData();
  form.set('organizationId', FAKE_ORGANIZATION.id);
  form.set('email', email);
  form.set('role', 'member');
  return form;
};

describe('inviteAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  it('shows the page again with the refusal, when the role no longer may', async () => {
    await fake.addMember(BIA, 'member');
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(BIA)),
    );

    await expect(
      inviteAction(INITIAL_INVITE_STATE, inviteForm('carla@example.com')),
    ).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(FAKE_ORGANIZATION.id, 'general', 'forbidden'),
    );
  });

  it('keeps another refusal in the form', async () => {
    await fake.addMember(BIA, 'member');
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn('ana@example.com')),
    );

    const state = await inviteAction(INITIAL_INVITE_STATE, inviteForm(BIA));

    expect(state.fieldErrors?.email).toBeDefined();
    expect(redirect).not.toHaveBeenCalled();
  });
});
