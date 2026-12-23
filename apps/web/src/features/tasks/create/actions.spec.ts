import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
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
import type { TaskFormValues } from '../task-fields';
import { createTaskAction } from './actions';
import { initialCreateState } from './create-form-state';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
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
const ACME = {
  id: FAKE_ORGANIZATION.id,
  name: 'Acme',
  logoUrl: null,
  role: 'owner' as const,
};

describe('CA-19: createTaskAction', () => {
  const fake = useFakeApi();

  beforeEach(async () => {
    vi.mocked(refresh).mockReset();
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
  });

  /** The tasks as the fake API keeps them. */
  const tasks = async () => (await fake.drive('GET', '/__tasks')) as FakeTask[];

  /** The creations of a task the fake API received. */
  const creations = async () =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).requests.filter(
      ({ method, path }) => method === 'POST' && path.endsWith('/tasks'),
    );

  /** Makes bia a member of Acme: the id of her account. */
  async function biaJoins(): Promise<string> {
    await fake.addMember(BIA, 'member');
    await fake.drive('POST', '/__tasks', { title: 'De bia', assignee: BIA });
    return (await tasks())[0].assignee!.id;
  }

  /** Sends the form, with `values` over the ones it opens with. */
  function create(values: Partial<TaskFormValues>) {
    const form = new FormData();
    for (const [field, value] of Object.entries({
      ...initialCreateState.values,
      ...values,
    })) {
      form.set(field, value);
    }
    return createTaskAction(initialCreateState, form);
  }

  /** Sends the form, which creates the task: as the fake API keeps it. */
  async function created(values: Partial<TaskFormValues>): Promise<FakeTask> {
    await expect(create(values)).rejects.toBe(REDIRECTED);
    return (await tasks()).at(-1)!;
  }

  it('creates the task with every field and goes to its page, telling it was created', async () => {
    const task = await created({
      title: '  Escrever o relatório  ',
      description: 'Para a diretoria',
      status: 'doing',
      dueDate: '2026-12-24',
      dueTime: '09:00',
    });

    expect(task).toMatchObject({
      organizationId: ACME.id,
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      status: 'doing',
      dueAt: '2026-12-24T12:00:00.000Z',
    });
    expect(redirect).toHaveBeenCalledExactlyOnceWith(
      `/tasks/${task.id}?notice=task-created&title=Escrever+o+relat%C3%B3rio`,
    );
  });

  it('creates a task with only the title: the empty fields stay out', async () => {
    expect(await created({ title: 'Ligar para o cliente' })).toMatchObject({
      title: 'Ligar para o cliente',
      status: 'todo',
      description: null,
      assignee: null,
      dueAt: null,
    });
  });

  it('CA-17: sends the assignee chosen, and a day with no time as 23:59 of Brasília', async () => {
    const bia = await biaJoins();

    expect(
      await created({
        title: 'Escrever o relatório',
        assigneeId: bia,
        dueDate: '2026-12-24',
      }),
    ).toMatchObject({
      assignee: { id: bia, email: BIA },
      dueAt: '2026-12-25T02:59:00.000Z',
    });
  });

  it('CA-18: sends a day and a time as the clock of Brasília', async () => {
    expect(
      await created({
        title: 'Escrever o relatório',
        dueDate: '2026-12-24',
        dueTime: '18:30',
      }),
    ).toMatchObject({ dueAt: '2026-12-24T21:30:00.000Z' });
  });

  it('sends the line breaks of the description as one character', async () => {
    expect(
      await created({ title: 'A', description: 'Um\r\nDois' }),
    ).toMatchObject({ description: 'Um\nDois' });
  });

  it.each([
    [
      'a title of spaces',
      { title: '   ' },
      { title: 'Informe o título da tarefa' },
    ],
    [
      'a time with no day',
      { title: 'A', dueTime: '09:00' },
      { dueAt: 'Informe um prazo válido' },
    ],
    [
      'a day that is not one',
      { title: 'A', dueDate: '2026-02-31', dueTime: '09:00' },
      { dueAt: 'Informe um prazo válido' },
    ],
  ])('refuses %s, with no call', async (_, values, fieldErrors) => {
    expect(await create(values)).toEqual({
      // What was typed stays in the form.
      values: { ...initialCreateState.values, ...values },
      fieldErrors,
    });
    expect(await creations()).toEqual([]);
  });

  it('tells the title of another task under its field, keeping the values', async () => {
    await fake.drive('POST', '/__tasks', { title: 'Escrever o relatório' });
    const values = {
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      status: 'done',
      assigneeId: '',
      dueDate: '2026-12-24',
      dueTime: '09:00',
    };

    expect(await create(values)).toEqual({
      values,
      fieldErrors: {
        title: 'Já existe uma tarefa com este título na organização',
      },
    });
    expect(await tasks()).toHaveLength(1);
  });

  it('tells an assignee that left the organization under its field', async () => {
    const bia = await biaJoins();
    await fake.drive('DELETE', `/__organizations/${ACME.id}/members`, {
      email: BIA,
    });

    const state = await create({ title: 'A', assigneeId: bia });

    expect(state).toMatchObject({
      values: { assigneeId: bia },
      fieldErrors: { assigneeId: 'Escolha um membro da organização' },
    });
  });

  it('tells the field the API refused under it', async () => {
    const state = await create({ title: 'a'.repeat(201) });

    expect(state.fieldErrors).toEqual({
      title: 'Use um título de 1 a 200 caracteres',
    });
  });

  it('asks for a verified email, with the link to the account', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: ANA });

    expect(await create({ title: 'A' })).toEqual({
      values: { ...initialCreateState.values, title: 'A' },
      formError: 'Confirme seu email para mudar as tarefas.',
      unverified: true,
    });
    expect(await tasks()).toEqual([]);
  });

  it('tells the generic error to who is no longer a member', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(BIA)),
    );

    expect((await create({ title: 'A' })).formError).toBe(GENERIC_ERROR);
  });

  it('tells the generic error when the API does not answer', async () => {
    fake.setState('offline');

    expect((await create({ title: 'A' })).formError).toBe(GENERIC_ERROR);
  });

  it('goes to the login without a session, back to the form', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    await expect(create({ title: 'A' })).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith('/login?next=%2Ftasks%2Fnew');
  });

  it('ends the session the API refused, back to the form', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await expect(create({ title: 'A' })).rejects.toBe(REDIRECTED);

    expect(await creations()).toHaveLength(1);
    expect(endRefusedSession).toHaveBeenCalledExactlyOnceWith('/tasks/new');
  });

  it('ends the session refused when reading the active organization, with no call', async () => {
    vi.mocked(readActiveOrganization).mockResolvedValue({
      status: 'signed-out',
    });

    await expect(create({ title: 'A' })).rejects.toBe(REDIRECTED);

    expect(endRefusedSession).toHaveBeenCalledExactlyOnceWith('/tasks/new');
    expect(await creations()).toEqual([]);
  });

  it.each([['none'], ['choose'], ['unavailable']] as const)(
    'creates nothing, and reads the page again, when the active organization is %s',
    async (status) => {
      vi.mocked(readActiveOrganization).mockResolvedValue(
        status === 'choose' ? { status, organizations: [ACME] } : { status },
      );

      const state = await create({ title: 'A' });

      expect(state).toEqual({
        values: { ...initialCreateState.values, title: 'A' },
        formError: GENERIC_ERROR,
      });
      expect(refresh).toHaveBeenCalledOnce();
      expect(await creations()).toEqual([]);
    },
  );
});
