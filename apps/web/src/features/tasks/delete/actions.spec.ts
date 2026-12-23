import { redirect } from 'next/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
  type FakeTask,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { deleteTaskAction } from './actions';

vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));
vi.mock('@/lib/session/active-organization', () => ({
  readActiveOrganization: vi.fn(),
}));

// As Next: a redirect, or ending the session, ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const TITLE = 'Escrever o relatório';
const ACME = {
  id: FAKE_ORGANIZATION.id,
  name: 'Acme',
  logoUrl: null,
  role: 'owner' as const,
};

describe('CA-19: deleteTaskAction', () => {
  const fake = useFakeApi();
  /** The task of Acme the confirmation is of. */
  let id: string;

  beforeEach(async () => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
    vi.mocked(getAuthenticatedApi)
      .mockReset()
      .mockResolvedValue(fake.client(await fake.signIn(ANA)));
    vi.mocked(readActiveOrganization)
      .mockReset()
      .mockResolvedValue({
        status: 'active',
        organization: ACME,
        organizations: [ACME],
      });
    ({ id } = (await fake.drive('POST', '/__tasks', { title: TITLE })) as {
      id: string;
    });
  });

  const hasTask = async () =>
    ((await fake.drive('GET', '/__tasks')) as FakeTask[]).some(
      (task) => task.id === id,
    );

  /** The deletions the fake API received. */
  const deletions = async () =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).requests.filter(
      ({ method }) => method === 'DELETE',
    );

  /** Confirms the deletion of the task: the action always redirects. */
  async function confirm() {
    const form = new FormData();
    form.set('taskId', id);
    form.set('title', TITLE);
    await expect(deleteTaskAction(form)).rejects.toBe(REDIRECTED);
  }

  it('deletes the task and goes to the list, telling it by its title', async () => {
    await confirm();

    expect(await hasTask()).toBe(false);
    expect(redirect).toHaveBeenCalledExactlyOnceWith(
      '/tasks?notice=task-deleted&title=Escrever+o+relat%C3%B3rio',
    );
  });

  it('goes to the list, telling the task is gone, when it no longer exists', async () => {
    await fake.drive('DELETE', `/__tasks/${id}`);

    await confirm();

    expect(redirect).toHaveBeenCalledExactlyOnceWith('/tasks?notice=task-gone');
  });

  it('goes to the list, with no notice, when the account is no longer a member', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(BIA)),
    );

    await confirm();

    expect(redirect).toHaveBeenCalledExactlyOnceWith('/tasks');
    expect(await hasTask()).toBe(true);
  });

  it('goes back to the task, telling why the API refused: the email not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: ANA });

    await confirm();

    expect(redirect).toHaveBeenCalledExactlyOnceWith(
      `/tasks/${id}?notice=action-refused&problem=email_unverified`,
    );
    expect(await hasTask()).toBe(true);
  });

  it('goes back to the task, with no code, when the API does not answer', async () => {
    fake.setState('offline');

    await confirm();

    expect(redirect).toHaveBeenCalledExactlyOnceWith(
      `/tasks/${id}?notice=action-refused`,
    );
  });

  it('goes to the login without a session, back to the task', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    await confirm();

    expect(redirect).toHaveBeenCalledExactlyOnceWith(
      `/login?next=${encodeURIComponent(`/tasks/${id}`)}`,
    );
  });

  it('ends the session the API refused, back to the task', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await confirm();

    expect(await deletions()).toHaveLength(1);
    expect(endRefusedSession).toHaveBeenCalledExactlyOnceWith(`/tasks/${id}`);
    expect(await hasTask()).toBe(true);
  });

  it('ends the session refused when reading the active organization, with no call', async () => {
    vi.mocked(readActiveOrganization).mockResolvedValue({
      status: 'signed-out',
    });

    await confirm();

    expect(endRefusedSession).toHaveBeenCalledExactlyOnceWith(`/tasks/${id}`);
    expect(await deletions()).toEqual([]);
  });

  it.each([['none'], ['choose'], ['unavailable']] as const)(
    'deletes nothing and goes to the list, which tells why, when the active organization is %s',
    async (status) => {
      vi.mocked(readActiveOrganization).mockResolvedValue(
        status === 'choose' ? { status, organizations: [ACME] } : { status },
      );

      await confirm();

      expect(redirect).toHaveBeenCalledExactlyOnceWith('/tasks');
      expect(await deletions()).toEqual([]);
    },
  );
});
