import { FAKE_ORGANIZATION } from '../../../test/fake-api';
import { useFakeApi } from '../../../test/unit-api';
import { findTask } from './find-task.api';

describe('findTask', () => {
  const fake = useFakeApi();

  /** Creates a task, of Acme by default; its id. */
  const createTask = async (task: Record<string, string>) =>
    ((await fake.drive('POST', '/__tasks', task)) as { id: string }).id;

  it('gives back the task of the organization', async () => {
    const id = await createTask({
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      status: 'doing',
      dueAt: '2026-12-24T12:00:00.000Z',
      createdAt: '2026-12-01T12:00:00.000Z',
    });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await findTask(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: true,
      status: 200,
      data: {
        id,
        title: 'Escrever o relatório',
        description: 'Para a diretoria',
        status: 'doing',
        dueAt: '2026-12-24T12:00:00.000Z',
        createdAt: '2026-12-01T12:00:00.000Z',
      },
    });
  });

  it('answers 404 task_not_found for the task of another organization', async () => {
    const globex = (
      (await fake.drive('POST', '/__organizations', {
        name: 'Globex',
        members: [{ email: 'ana@example.com', role: 'member' }],
      })) as { id: string }
    ).id;
    const id = await createTask({ title: 'Da Globex', organizationId: globex });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await findTask(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/task_not_found' },
    });
  });

  it('answers 400 for an id that is not a UUID', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await findTask(api, FAKE_ORGANIZATION.id, 'abc');

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: { type: '/problems/validation_error' },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await findTask(api, FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });

    const answer = await findTask(fake.client(), FAKE_ORGANIZATION.id, id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const id = await createTask({ title: 'Escrever o relatório' });
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await findTask(api, FAKE_ORGANIZATION.id, id)).toEqual({
      ok: false,
    });
  });
});
