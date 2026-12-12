import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { updateTask } from './update-task.api';

describe('updateTask', () => {
  const fake = useFakeApi();

  /** Creates a task, of Acme by default; its id. */
  const createTask = async (task: Record<string, string>) =>
    ((await fake.drive('POST', '/__tasks', task)) as { id: string }).id;

  it('gives back the task changed, with the fields left out as they were', async () => {
    const id = await createTask({
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      dueAt: '2026-12-24T12:00:00.000Z',
    });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await updateTask(api, FAKE_ORGANIZATION.id, id, {
      title: 'Escrever o relatório anual',
      status: 'done',
    });

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: {
        id,
        title: 'Escrever o relatório anual',
        description: 'Para a diretoria',
        status: 'done',
        dueAt: '2026-12-24T12:00:00.000Z',
      },
    });
  });

  it('answers 409 task_title_taken for the title of another task', async () => {
    await createTask({ title: 'A' });
    const id = await createTask({ title: 'B' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await updateTask(api, FAKE_ORGANIZATION.id, id, {
      title: 'A',
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/task_title_taken' },
    });
  });

  it.each([
    ['title', { title: 'a'.repeat(201) }],
    ['description', { description: 'a'.repeat(2001) }],
    ['dueAt', { dueAt: '2026-12-24T09:00' }],
  ])(
    'answers 400 on the field for a %s out of the rules',
    async (path, changes) => {
      const id = await createTask({ title: 'Escrever o relatório' });
      const api = fake.client(await fake.signIn('ana@example.com'));

      const answer = await updateTask(api, FAKE_ORGANIZATION.id, id, changes);

      expect(answer).toMatchObject({
        ok: false,
        status: 400,
        problem: { type: '/problems/validation_error', errors: [{ path }] },
      });
    },
  );

  it('answers 404 task_not_found for a task that is gone', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    await fake.drive('DELETE', `/__tasks/${id}`);
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await updateTask(api, FAKE_ORGANIZATION.id, id, {
      status: 'done',
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/task_not_found' },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await updateTask(api, FAKE_ORGANIZATION.id, id, {
      status: 'done',
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });

    const answer = await updateTask(fake.client(), FAKE_ORGANIZATION.id, id, {
      status: 'done',
    });

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await updateTask(api, FAKE_ORGANIZATION.id, id, {
      status: 'done',
    });

    expect(answer).toEqual({ ok: false });
  });
});
