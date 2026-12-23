import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { actionRefusedPath, organizationSavedPath } from '@/lib/navigation';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { renameOrganizationAction } from './actions';
import { initialRenameState } from './rename-form-state';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const BIA = 'bia@example.com';

const renameForm = (name: string) => {
  const form = new FormData();
  form.set('organizationId', FAKE_ORGANIZATION.id);
  form.set('name', name);
  return form;
};

describe('renameOrganizationAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  beforeEach(() => {
    vi.mocked(refresh).mockClear();
  });

  it('renders the area again and goes to the tab General with the notice', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn('ana@example.com')),
    );

    await expect(
      renameOrganizationAction(
        initialRenameState('Acme'),
        renameForm('Acme Brasil'),
      ),
    ).rejects.toBe(REDIRECTED);

    expect(refresh).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(
      organizationSavedPath(FAKE_ORGANIZATION.id),
    );
    expect(organizationSavedPath(FAKE_ORGANIZATION.id)).toBe(
      `/organizations/${FAKE_ORGANIZATION.id}?notice=organization-saved`,
    );
  });

  it('shows the page again with the refusal, when the role no longer may', async () => {
    await fake.addMember(BIA, 'member');
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(BIA)),
    );

    await expect(
      renameOrganizationAction(
        initialRenameState('Acme'),
        renameForm('Acme Brasil'),
      ),
    ).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(FAKE_ORGANIZATION.id, 'general', 'forbidden'),
    );
  });

  it('asks for the name, without calling the API, for a name of spaces', async () => {
    vi.mocked(getAuthenticatedApi).mockClear();

    const state = await renameOrganizationAction(
      initialRenameState('Acme'),
      renameForm('   '),
    );

    expect(state).toEqual({
      values: { name: '   ' },
      fieldErrors: { name: 'Informe o nome da organização' },
    });
    expect(getAuthenticatedApi).not.toHaveBeenCalled();
  });

  it('keeps another refusal in the form', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn('ana@example.com')),
    );

    const state = await renameOrganizationAction(
      initialRenameState('Acme'),
      renameForm('Acme Brasil'),
    );

    expect(state).toMatchObject({ unverified: true });
    expect(redirect).not.toHaveBeenCalled();
  });
});
