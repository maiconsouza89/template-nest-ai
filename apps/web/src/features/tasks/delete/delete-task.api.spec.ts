import { FAKE_ORGANIZATION, type FakeTask } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { deleteTask } from './delete-task.api';

const ANA = 'ana@example.com';

describe('deleteTask', () => {
  const fake = useFakeApi();

  /** Creates a task, of Acme by default; its id. */
  const createTask = async (task: Record<string, string>) =>
    ((await fake.drive('POST', '/__tasks', task)) as { id: string }).id;

  const hasTask = async (id: string) =>
    ((await fake.drive('GET', '/__tasks')) as FakeTask[]).some(
      (task) => task.id === id,
    );

  it('deletes the task: 204', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await deleteTask(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({ ok: true, status: 204 });
    expect(await hasTask(id)).toBe(false);
  });

  it('answers 404 task_not_found for a task deleted before', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    const api = fake.client(await fake.signIn(ANA));
    await deleteTask(api, FAKE_ORGANIZATION.id, id);

    const answer = await deleteTask(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/task_not_found' },
    });
  });

  it('answers 404 task_not_found for the task of another organization', async () => {
    const globex = (
      (await fake.drive('POST', '/__organizations', {
        name: 'Globex',
        members: [{ email: ANA, role: 'member' }],
      })) as { id: string }
    ).id;
    const id = await createTask({ title: 'Da Globex', organizationId: globex });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await deleteTask(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/task_not_found' },
    });
    expect(await hasTask(id)).toBe(true);
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    const api = fake.client(await fake.signIn(ANA));

    const answer = await deleteTask(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
    expect(await hasTask(id)).toBe(true);
  });

  it('answers 401 without a session', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });

    const answer = await deleteTask(fake.client(), FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    const api = fake.client(await fake.signIn(ANA));
    fake.setState('offline');

    expect(await deleteTask(api, FAKE_ORGANIZATION.id, id)).toEqual({
      ok: false,
    });
  });
});
