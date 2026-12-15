import { FAKE_ORGANIZATION, taskCursor } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import type { TaskStatus } from '../task';
import { listTasks } from './list-tasks.api';

describe('listTasks', () => {
  const fake = useFakeApi();

  /** Creates a task of Acme; its id. */
  const createTask = async (task: {
    title: string;
    status?: TaskStatus;
    dueAt?: string;
    organizationId?: string;
  }) => ((await fake.drive('POST', '/__tasks', task)) as { id: string }).id;

  it('gives back the first page of the tasks, the newest first', async () => {
    const report = await createTask({
      title: 'Escrever o relatório',
      dueAt: '2026-12-24T09:00:00-03:00',
    });
    const contract = await createTask({
      title: 'Revisar contrato',
      status: 'done',
    });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({
      ok: true,
      status: 200,
      data: {
        items: [
          expect.objectContaining({
            id: contract,
            title: 'Revisar contrato',
            status: 'done',
            dueAt: null,
          }),
          expect.objectContaining({
            id: report,
            title: 'Escrever o relatório',
            description: null,
            status: 'todo',
            dueAt: '2026-12-24T12:00:00.000Z',
          }),
        ],
        nextCursor: null,
      },
    });
  });

  it('gives back only the tasks of the organization', async () => {
    const globex = (
      (await fake.drive('POST', '/__organizations', {
        name: 'Globex',
        members: [{ email: 'ana@example.com', role: 'member' }],
      })) as { id: string }
    ).id;
    await createTask({ title: 'Da Acme' });
    const other = await createTask({
      title: 'Da Globex',
      organizationId: globex,
    });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(api, globex);

    expect(answer.ok && answer.data.items.map(({ id }) => id)).toEqual([other]);
  });

  it('gives back 20 tasks a page, and the cursor of the next', async () => {
    const ids = [];
    for (let index = 1; index <= 21; index += 1) {
      ids.push(await createTask({ title: `Tarefa ${index}` }));
    }
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(api, FAKE_ORGANIZATION.id);

    expect(answer.ok && answer.data.items).toHaveLength(20);
    // The newest first: the first one created is on the next page.
    expect(answer.ok && answer.data.nextCursor).toBe(
      taskCursor('newest', { id: ids[1], dueAt: null }),
    );
  });

  it('gives back only the tasks of the status', async () => {
    await createTask({ title: 'Escrever o relatório' });
    const contract = await createTask({
      title: 'Revisar contrato',
      status: 'done',
    });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(api, FAKE_ORGANIZATION.id, {
      status: 'done',
    });

    expect(answer.ok && answer.data).toEqual({
      items: [expect.objectContaining({ id: contract, status: 'done' })],
      nextCursor: null,
    });
  });

  it('gives back the page after the cursor, given apart from the query', async () => {
    const report = await createTask({ title: 'Escrever o relatório' });
    const contract = await createTask({ title: 'Revisar contrato' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(
      api,
      FAKE_ORGANIZATION.id,
      { sort: 'oldest' },
      taskCursor('oldest', { id: report, dueAt: null }),
    );

    expect(answer.ok && answer.data).toEqual({
      items: [expect.objectContaining({ id: contract })],
      nextCursor: null,
    });
  });

  it('gives back only the tasks with the search in the title', async () => {
    const report = await createTask({ title: 'Escrever o relatório' });
    await createTask({ title: 'Pagar contas' });
    const review = await createTask({ title: 'Revisar Relatório' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(api, FAKE_ORGANIZATION.id, { q: 'relat' });

    expect(answer.ok && answer.data.items.map(({ id }) => id)).toEqual([
      review,
      report,
    ]);
  });

  it.each([
    ['oldest', ['report', 'contract', 'bills']],
    ['due', ['contract', 'report', 'bills']],
  ] as const)('gives back the tasks in the order %s', async (sort, order) => {
    const ids = {
      report: await createTask({
        title: 'Escrever o relatório',
        dueAt: '2026-12-24T12:00:00.000Z',
      }),
      contract: await createTask({
        title: 'Revisar contrato',
        dueAt: '2026-12-20T12:00:00.000Z',
      }),
      bills: await createTask({ title: 'Pagar contas' }),
    };
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(api, FAKE_ORGANIZATION.id, { sort });

    expect(answer.ok && answer.data.items.map(({ id }) => id)).toEqual(
      order.map((name) => ids[name]),
    );
  });

  it('gives back the 401 when the API refuses the session', async () => {
    const answer = await listTasks(fake.client(), FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('gives back the 403 email_unverified of an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTasks(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('gives back the 404 organization_not_found to who is not a member', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await listTasks(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('gives back no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await listTasks(api, FAKE_ORGANIZATION.id)).toEqual({ ok: false });
  });
});
