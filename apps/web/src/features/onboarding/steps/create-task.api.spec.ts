import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { createTask } from './create-task.api';

describe('createTask', () => {
  const fake = useFakeApi();

  it('gives back the task created, with only its title', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(
      api,
      FAKE_ORGANIZATION.id,
      '  Revisar o contrato do fornecedor  ',
    );

    expect(answer).toMatchObject({
      ok: true,
      status: 201,
      data: {
        title: 'Revisar o contrato do fornecedor',
        status: 'todo',
        description: null,
        dueAt: null,
        assignee: null,
      },
    });
  });

  it('answers 400 on the title for one longer than 200 characters', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(api, FAKE_ORGANIZATION.id, 'a'.repeat(201));

    expect(answer).toMatchObject({
      ok: false,
      status: 400,
      problem: {
        type: '/problems/validation_error',
        errors: [{ path: 'title' }],
      },
    });
  });

  it('answers 409 task_title_taken for the title of another task', async () => {
    await fake.drive('POST', '/__tasks', { title: 'Agendar reunião' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(
      api,
      FAKE_ORGANIZATION.id,
      'Agendar reunião',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 409,
      problem: { type: '/problems/task_title_taken' },
    });
  });

  it('answers 403 email_unverified for an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await createTask(
      api,
      FAKE_ORGANIZATION.id,
      'Agendar reunião',
    );

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await createTask(
      fake.client(),
      FAKE_ORGANIZATION.id,
      'Agendar reunião',
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });
});
