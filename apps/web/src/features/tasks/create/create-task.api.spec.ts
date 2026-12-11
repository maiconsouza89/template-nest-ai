import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { createTask } from './create-task.api';

describe('createTask', () => {
  const fake = useFakeApi();

  it('gives back the task created, its title trimmed, todo by default', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(api, FAKE_ORGANIZATION.id, {
      title: '  Ligar para o cliente  ',
    });

    expect(answer).toMatchObject({
      ok: true,
      status: 201,
      data: {
        title: 'Ligar para o cliente',
        status: 'todo',
        description: null,
        dueAt: null,
      },
    });
  });

  it('gives back the task with every field given', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(api, FAKE_ORGANIZATION.id, {
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      status: 'doing',
      dueAt: '2026-12-24T12:00:00.000Z',
    });

    expect(answer).toMatchObject({
      ok: true,
      status: 201,
      data: {
        title: 'Escrever o relatório',
        description: 'Para a diretoria',
        status: 'doing',
        dueAt: '2026-12-24T12:00:00.000Z',
      },
    });
  });

  it('answers 409 task_title_taken for the title of another task', async () => {
    await fake.drive('POST', '/__tasks', { title: 'Escrever o relatório' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(api, FAKE_ORGANIZATION.id, {
      title: 'Escrever o relatório',
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/task_title_taken' },
    });
  });

  it('answers 400 on the field for a title out of the rules', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(api, FAKE_ORGANIZATION.id, {
      title: 'a'.repeat(201),
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: {
        type: '/problems/validation_error',
        errors: [{ path: 'title' }],
      },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(api, FAKE_ORGANIZATION.id, {
      title: 'Escrever o relatório',
    });

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await createTask(fake.client(), FAKE_ORGANIZATION.id, {
      title: 'Escrever o relatório',
    });

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await createTask(api, FAKE_ORGANIZATION.id, {
      title: 'Escrever o relatório',
    });

    expect(answer).toEqual({ ok: false });
  });
});
