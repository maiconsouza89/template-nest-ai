import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import type { Task } from '../task';
import { updateTaskAction } from './actions';
import { initialEditState } from './edit-form-state';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));
vi.mock('@/lib/session/active-organization', () => ({
  readActiveOrganization: vi.fn(),
}));

// As Next: ending the session redirects, which ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';
const ACME = { id: FAKE_ORGANIZATION.id, name: 'Acme' };

describe('updateTaskAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
    vi.mocked(readActiveOrganization)
      .mockReset()
      .mockResolvedValue({
        status: 'active',
        organization: ACME,
        organizations: [ACME],
      });
  });

  /** Creates a task of Acme, as the API answers it. */
  async function createTask(task: Record<string, string>): Promise<Task> {
    const { id } = (await fake.drive('POST', '/__tasks', task)) as Task;
    const tasks = (await fake.drive('GET', '/__tasks')) as Task[];
    return tasks.find((each) => each.id === id)!;
  }

  /** Has ana send the form of `task`, with `changes` over what it shows. */
  async function save(task: Task, changes: Record<string, string>) {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(ANA)),
    );
    const initial = initialEditState(task);
    const form = new FormData();
    form.set('taskId', task.id);
    for (const [field, value] of Object.entries({
      ...initial.values,
      ...changes,
    })) {
      form.set(field, value);
    }
    return updateTaskAction(initial, form);
  }

  /** The changes of a task the fake API received. */
  const changes = async () =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).requests.filter(
      ({ method }) => method === 'PATCH',
    );

  it('refuses a due date that is not one, with no call', async () => {
    const task = await createTask({ title: 'A' });

    const state = await save(task, { dueAt: '2026-02-31T09:00' });

    expect(state.fieldErrors).toEqual({ dueAt: 'Informe um prazo válido' });
    expect(await changes()).toEqual([]);
  });

  it('tells only the emptied field the task has', async () => {
    const task = await createTask({ title: 'A', description: 'X' });

    const state = await save(task, { description: '' });

    expect(state.fieldErrors).toEqual({
      description: 'A descrição gravada não pode ser apagada',
    });
    expect(await changes()).toEqual([]);
  });

  it('sends the line breaks of the description as one character', async () => {
    const task = await createTask({ title: 'A' });

    const state = await save(task, { description: 'Um\r\nDois' });

    expect(state).toMatchObject({
      success: 'Tarefa salva',
      values: { description: 'Um\nDois' },
    });
  });

  it('ends the session the API refused', async () => {
    const task = await createTask({ title: 'A', description: 'X' });
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());
    const form = new FormData();
    form.set('taskId', task.id);
    form.set('title', 'B');
    form.set('description', 'X');
    form.set('status', 'todo');

    await expect(updateTaskAction(initialEditState(task), form)).rejects.toBe(
      REDIRECTED,
    );

    expect(endRefusedSession).toHaveBeenCalledWith(`/tasks/${task.id}`);
  });

  it.each([['none'], ['choose'], ['unavailable']] as const)(
    'changes nothing when the active organization is %s',
    async (status) => {
      const task = await createTask({ title: 'A' });
      vi.mocked(readActiveOrganization).mockResolvedValue(
        status === 'choose' ? { status, organizations: [ACME] } : { status },
      );

      const state = await save(task, { title: 'B' });

      expect(state.formError).toBe('Algo deu errado. Tente de novo.');
      expect(await changes()).toEqual([]);
    },
  );
});
