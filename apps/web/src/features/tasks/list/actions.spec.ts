import { redirect } from 'next/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { FAKE_ORGANIZATION, taskCursor } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { loadMoreTasksAction } from './actions';
import type { TaskListQuery } from './task-list-query';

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
const ACME = {
  id: FAKE_ORGANIZATION.id,
  name: 'Acme',
  logoUrl: null,
  role: 'owner' as const,
};

/** "Carregar mais" in the list of Acme. */
const loadMore = (filter: TaskListQuery, cursor: string) =>
  loadMoreTasksAction(filter, cursor, ACME.id);

describe('loadMoreTasksAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
    vi.mocked(readActiveOrganization)
      .mockReset()
      .mockResolvedValue({
        status: 'active',
        organization: ACME,
        organizations: [ACME],
      });
  });

  /** Creates the tasks of Acme of `titles`, in this order; their ids. */
  async function createTasks(
    ...tasks: { title: string; status?: string }[]
  ): Promise<string[]> {
    const ids = [];
    for (const task of tasks) {
      ids.push(
        ((await fake.drive('POST', '/__tasks', task)) as { id: string }).id,
      );
    }
    return ids;
  }

  const signInAna = async () =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn('ana@example.com')));

  it('gives back the page after the cursor, in the tab, the search and the order, and when it was read', async () => {
    const [first, , third] = await createTasks(
      { title: 'Relatório 1' },
      { title: 'Relatório 2', status: 'done' },
      { title: 'Relatório 3' },
      { title: 'Contas' },
    );
    await signInAna();
    const before = Date.now();

    const answer = await loadMore(
      { status: 'todo', q: 'relat', sort: 'oldest' },
      taskCursor('oldest', { id: first, dueAt: null }),
    );

    expect(answer).toEqual({
      ok: true,
      items: [expect.objectContaining({ id: third })],
      nextCursor: null,
      now: expect.any(String),
    });
    const now = answer.ok ? Date.parse(answer.now) : NaN;
    expect(now).toBeGreaterThanOrEqual(before);
    expect(now).toBeLessThanOrEqual(Date.now());
  });

  it('reads the tab, the search and the order as the URL: a value the API would refuse is none', async () => {
    const [first, second] = await createTasks(
      { title: 'A' },
      { title: 'B', status: 'done' },
    );
    await signInAna();

    const answer = await loadMore(
      {
        status: 'xyz',
        q: 42,
        sort: 'title',
      } as unknown as TaskListQuery,
      taskCursor('newest', { id: second, dueAt: null }),
    );

    expect(answer.ok && answer.items.map(({ id }) => id)).toEqual([first]);
  });

  it.each([[''], [undefined], [42]])(
    'refuses the cursor %s, with no call',
    async (cursor) => {
      await signInAna();

      expect(
        await loadMore({ sort: 'newest' }, cursor as unknown as string),
      ).toEqual({ ok: false });
      expect(getAuthenticatedApi).not.toHaveBeenCalled();
    },
  );

  it('tells it could not read the page when the API does not answer', async () => {
    await signInAna();
    fake.setState('offline');

    expect(await loadMore({ sort: 'newest' }, 'x')).toEqual({
      ok: false,
    });
  });

  it('goes to the login without a session, back to the list', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    await expect(loadMore({ status: 'todo', sort: 'due' }, 'x')).rejects.toBe(
      REDIRECTED,
    );

    expect(redirect).toHaveBeenCalledWith(
      `/login?next=${encodeURIComponent('/tasks?status=todo&sort=due')}`,
    );
  });

  it('ends the session the API refused, back to the list', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await expect(loadMore({ q: 'relat', sort: 'newest' }, 'x')).rejects.toBe(
      REDIRECTED,
    );

    expect(endRefusedSession).toHaveBeenCalledWith('/tasks?q=relat');
  });

  it('goes to the list, read again, when another organization became the active one', async () => {
    await signInAna();
    const globex = {
      id: '0198c0de-0000-7000-8000-00000000a002',
      name: 'Globex',
      logoUrl: null,
      role: 'member' as const,
    };
    vi.mocked(readActiveOrganization).mockResolvedValue({
      status: 'active',
      organization: globex,
      organizations: [ACME, globex],
    });

    await expect(
      loadMore({ status: 'done', sort: 'newest' }, 'x'),
    ).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith('/tasks?status=done');
  });

  it.each([['none'], ['choose']] as const)(
    'goes to the list, which tells why, when the active organization is %s',
    async (status) => {
      await signInAna();
      vi.mocked(readActiveOrganization).mockResolvedValue(
        status === 'choose' ? { status, organizations: [ACME] } : { status },
      );

      await expect(loadMore({ sort: 'oldest' }, 'x')).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith('/tasks?sort=oldest');
    },
  );
});
