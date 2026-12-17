import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { ACCOUNT_DELETED_LOGIN_PATH } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { deleteSession } from '@/lib/session/session';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { deleteAccountAction } from './actions';
import { INITIAL_DELETE_ACCOUNT_STATE } from './delete-account-state';

vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));
vi.mock('@/lib/session/session', () => ({ deleteSession: vi.fn() }));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const REFUSED = new Error('REFUSED_SESSION');

const PASSWORD = 'senha-da-ana-123';

const passwordForm = (password: string) => {
  const form = new FormData();
  form.set('password', password);
  return form;
};

const submit = (password: string) =>
  deleteAccountAction(INITIAL_DELETE_ACCOUNT_STATE, passwordForm(password));

describe('deleteAccountAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession)
      .mockReset()
      .mockImplementation(() => {
        throw REFUSED;
      });
    vi.mocked(deleteSession).mockReset();
  });

  const signedIn = async () =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn('ana@example.com')));

  const deletions = async () =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).requests.filter(
      ({ method, path }) => method === 'DELETE' && path === '/api/v1/users/me',
    );

  it('deletes the account, drops the cookie and goes to the login with the notice', async () => {
    await signedIn();

    await expect(submit(PASSWORD)).rejects.toBe(REDIRECTED);

    expect(deleteSession).toHaveBeenCalledOnce();
    expect(redirect).toHaveBeenCalledWith(ACCOUNT_DELETED_LOGIN_PATH);
  });

  it('asks for the password, and does not call the API, without one', async () => {
    await signedIn();

    expect(await submit('')).toEqual({ passwordError: 'Informe sua senha' });
    expect(await deletions()).toEqual([]);
  });

  it('shows a wrong password in the field', async () => {
    await signedIn();

    expect(await submit('outra-senha')).toEqual({
      passwordError: 'Senha incorreta',
    });
    expect(deleteSession).not.toHaveBeenCalled();
  });

  it('reads again the organizations that block it, on a 409', async () => {
    await signedIn();
    await fake.addMember('bia@example.com', 'member');

    expect(await submit(PASSWORD)).toEqual({
      blockingOrganizations: [FAKE_ORGANIZATION],
    });
  });

  it('ends a session the API refused', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await expect(submit(PASSWORD)).rejects.toBe(REFUSED);

    expect(endRefusedSession).toHaveBeenCalledWith('/account/danger');
  });

  it('keeps another refusal in the dialog', async () => {
    await signedIn();
    fake.setState('offline');

    expect(await submit(PASSWORD)).toEqual({ formError: GENERIC_ERROR });
  });

  it('goes to the login without a session', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    await expect(submit(PASSWORD)).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith('/login?next=%2Faccount%2Fdanger');
  });
});
