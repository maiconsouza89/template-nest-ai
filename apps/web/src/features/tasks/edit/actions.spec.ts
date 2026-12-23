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
const BIA = 'bia@example.com';
const ACME = {
  id: FAKE_ORGANIZATION.id,
  name: 'Acme',
  logoUrl: null,
  role: 'owner' as const,
};

describe('updateTaskAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect).mockReset();
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
    vi.mocked(readActiveOrganization)
      .mockReset()
      .mockResolvedValue({
        status: 'active',
        organization: ACME,
        organizations: [ACME],
      });
  });

  /** The tasks as the fake API keeps them. */
  const tasks = async () => (await fake.drive('GET', '/__tasks')) as FakeTask[];

  const taskOf = async (id: string) =>
    (await tasks()).find((each) => each.id === id)!;

  /** Creates a task of Acme, as the API answers it. */
  async function createTask(task: Record<string, string>): Promise<Task> {
    const { id } = (await fake.drive('POST', '/__tasks', task)) as Task;
    return taskOf(id);
  }

  /** Makes bia a member of Acme: the id of her account. */
  async function biaJoins(): Promise<string> {
    await fake.drive('POST', `/__organizations/${ACME.id}/members`, {
      email: BIA,
      role: 'member',
    });
    const { assignee } = await createTask({ title: 'De bia', assignee: BIA });
    return assignee!.id;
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

  it('goes to the task to read, telling it was saved', async () => {
    const task = await createTask({ title: 'A' });

    await save(task, { title: 'B', status: 'done' });

    expect(redirect).toHaveBeenCalledWith(
      `/tasks/${task.id}?notice=task-saved`,
    );
    expect(await taskOf(task.id)).toMatchObject({ title: 'B', status: 'done' });
  });

  it('sends the assignee chosen, by the id of the account', async () => {
    const bia = await biaJoins();
    const task = await createTask({ title: 'A' });

    await save(task, { assigneeId: bia });

    expect((await taskOf(task.id)).assignee).toEqual({
      id: bia,
      email: BIA,
      name: null,
      photoUrl: null,
    });
  });

  it('CA-24: sends no assignee as null, which takes it out', async () => {
    await biaJoins();
    const task = await createTask({ title: 'A', assignee: BIA });

    await save(task, { assigneeId: '' });

    expect(redirect).toHaveBeenCalled();
    expect((await taskOf(task.id)).assignee).toBeNull();
  });

  it('sends the due date of a day with a time, of Brasília', async () => {
    const task = await createTask({ title: 'A' });

    await save(task, { dueDate: '2026-12-24', dueTime: '09:00' });

    expect((await taskOf(task.id)).dueAt).toBe('2026-12-24T12:00:00.000Z');
  });

  it('sends the due date of a day with no time at 23:59 of Brasília', async () => {
    const task = await createTask({
      title: 'A',
      dueAt: '2026-12-24T12:00:00.000Z',
    });

    await save(task, { dueDate: '2026-12-26', dueTime: '' });

    expect((await taskOf(task.id)).dueAt).toBe('2026-12-27T02:59:00.000Z');
  });

  it('saves a task that has no description and no due date, both left empty', async () => {
    const task = await createTask({ title: 'A' });

    await save(task, { status: 'doing' });

    expect(redirect).toHaveBeenCalled();
    expect(await changes()).toHaveLength(1);
    expect(await taskOf(task.id)).toMatchObject({
      status: 'doing',
      description: null,
      dueAt: null,
    });
  });

  it('refuses a title of spaces, with no call', async () => {
    const task = await createTask({ title: 'A' });

    const state = await save(task, { title: '   ' });

    expect(state.fieldErrors).toEqual({ title: 'Informe o título da tarefa' });
    expect(await changes()).toEqual([]);
  });

  it('refuses a time with no day, with no call', async () => {
    const task = await createTask({ title: 'A' });

    const state = await save(task, { dueDate: '', dueTime: '09:00' });

    expect(state.fieldErrors).toEqual({ dueAt: 'Informe um prazo válido' });
    expect(await changes()).toEqual([]);
  });

  it('refuses a day that is not one, with no call', async () => {
    const task = await createTask({ title: 'A' });

    const state = await save(task, { dueDate: '2026-02-31' });

    expect(state.fieldErrors).toEqual({ dueAt: 'Informe um prazo válido' });
    expect(await changes()).toEqual([]);
  });

  it('does not erase the description the task has', async () => {
    const task = await createTask({ title: 'A', description: 'X' });

    const state = await save(task, { description: '' });

    expect(state.fieldErrors).toEqual({
      description: 'A descrição gravada não pode ser apagada',
    });
    expect(await changes()).toEqual([]);
  });

  it('does not erase the due date the task has', async () => {
    const task = await createTask({
      title: 'A',
      dueAt: '2026-12-24T12:00:00.000Z',
    });

    const state = await save(task, { dueDate: '', dueTime: '' });

    expect(state.fieldErrors).toEqual({
      dueAt: 'O prazo gravado não pode ser apagado',
    });
    expect(await changes()).toEqual([]);
  });

  it('tells an assignee that left the organization under its field', async () => {
    const bia = await biaJoins();
    const task = await createTask({ title: 'A' });
    await fake.drive('DELETE', `/__organizations/${ACME.id}/members`, {
      email: BIA,
    });

    const state = await save(task, { assigneeId: bia });

    expect(state.fieldErrors).toEqual({
      assigneeId: 'Escolha um membro da organização',
    });
    expect((await taskOf(task.id)).assignee).toBeNull();
  });

  it.each([
    ['reading it, for its empty fields', {}],
    ['changing it', { description: 'X', dueDate: '2026-12-24' }],
  ])('tells the task no longer exists, on %s', async (_, values) => {
    const task = await createTask({ title: 'A' });
    await fake.drive('DELETE', `/__tasks/${task.id}`);

    const state = await save(task, values);

    expect(state.formError).toBe('A tarefa não existe mais.');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('sends the line breaks of the description as one character', async () => {
    const task = await createTask({ title: 'A' });

    await save(task, { description: 'Um\r\nDois' });

    expect((await taskOf(task.id)).description).toBe('Um\nDois');
  });

  it('ends the session the API refused', async () => {
    const task = await createTask({ title: 'A', description: 'X' });
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());
    const form = new FormData();
    form.set('taskId', task.id);
    form.set('title', 'B');
    form.set('description', 'X');
    form.set('status', 'todo');
    form.set('dueDate', '2026-12-24');

    await expect(updateTaskAction(initialEditState(task), form)).rejects.toBe(
      REDIRECTED,
    );

    expect(endRefusedSession).toHaveBeenCalledWith(`/tasks/${task.id}`);
  });

  it('ends the session the API refused when reading the task, with no change', async () => {
    const task = await createTask({ title: 'A', description: 'X' });
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());
    const form = new FormData();
    form.set('taskId', task.id);
    form.set('title', 'B');
    form.set('description', 'X');
    form.set('status', 'todo');
    // No due date: the action reads the task, to tell an empty field from
    // an erased one, and that call is the one refused.
    form.set('dueDate', '');

    await expect(updateTaskAction(initialEditState(task), form)).rejects.toBe(
      REDIRECTED,
    );

    expect(endRefusedSession).toHaveBeenCalledWith(`/tasks/${task.id}`);
    const { requests } = (await fake.drive('GET', '/__auth')) as FakeAuthReport;
    expect(requests).toContainEqual(
      expect.objectContaining({
        method: 'GET',
        path: expect.stringContaining(`/tasks/${task.id}`),
      }),
    );
    expect(await changes()).toEqual([]);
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
