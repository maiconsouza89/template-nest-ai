import { redirect } from 'next/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { searchTasksAction } from './actions';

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

describe('searchTasksAction', () => {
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

  const createTask = (title: string, status = 'todo') =>
    fake.drive('POST', '/__tasks', { title, status });

  const signInAna = async () =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn('ana@example.com')));

  it('gives back the tasks of the active organization with the text, with the status to show', async () => {
    await createTask('Revisar contrato', 'doing');
    await createTask('Agendar reunião');
    await signInAna();

    expect(await searchTasksAction('  contr ', '/tasks')).toEqual({
      ok: true,
      items: [
        {
          id: expect.any(String),
          title: 'Revisar contrato',
          statusLabel: 'Em andamento',
        },
      ],
    });
  });

  it('cuts the text at the limit of the API', async () => {
    await createTask('Relatório');
    await signInAna();

    const answer = await searchTasksAction(`Relat${' '.repeat(300)}x`, '/');

    // Cut and trimmed, "Relat" finds it: whole, the API would refuse it.
    expect(answer).toEqual({
      ok: true,
      items: [expect.objectContaining({ title: 'Relatório' })],
    });
  });

  it.each([[''], ['   '], [42]])(
    'gives back none for the text %s, with no call',
    async (q) => {
      expect(await searchTasksAction(q as string, '/')).toEqual({
        ok: true,
        items: [],
      });
      expect(getAuthenticatedApi).not.toHaveBeenCalled();
    },
  );

  it.each([['none'], ['choose']] as const)(
    'gives back none, with no search, when the active organization is %s',
    async (status) => {
      await signInAna();
      vi.mocked(readActiveOrganization).mockResolvedValue(
        status === 'choose' ? { status, organizations: [ACME] } : { status },
      );

      expect(await searchTasksAction('contr', '/')).toEqual({
        ok: true,
        items: [],
      });
      const { requests } = (await fake.drive('GET', '/__auth')) as {
        requests: { path: string }[];
      };
      expect(requests.filter(({ path }) => path.endsWith('/tasks'))).toEqual(
        [],
      );
    },
  );

  it('tells it could not search when the API does not answer', async () => {
    await signInAna();
    fake.setState('offline');

    expect(await searchTasksAction('contr', '/')).toEqual({ ok: false });
  });

  it('tells it could not search when the organizations are unavailable', async () => {
    await signInAna();
    vi.mocked(readActiveOrganization).mockResolvedValue({
      status: 'unavailable',
    });

    expect(await searchTasksAction('contr', '/')).toEqual({ ok: false });
  });

  it('goes to the login without a session, back to the page', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    await expect(searchTasksAction('contr', '/tasks?status=todo')).rejects.toBe(
      REDIRECTED,
    );

    expect(redirect).toHaveBeenCalledWith(
      `/login?next=${encodeURIComponent('/tasks?status=todo')}`,
    );
  });

  it('ends the session the API refused, back to the page', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await expect(searchTasksAction('contr', '/account')).rejects.toBe(
      REDIRECTED,
    );

    expect(endRefusedSession).toHaveBeenCalledWith('/account');
  });

  it('goes back only to a path of the web', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await expect(searchTasksAction('contr', '//evil.example.com')).rejects.toBe(
      REDIRECTED,
    );

    expect(endRefusedSession).toHaveBeenCalledWith('/account');
  });
});
