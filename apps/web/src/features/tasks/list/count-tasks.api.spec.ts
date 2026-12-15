import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import type { TaskStatus } from '../task';
import { countTasks } from './count-tasks.api';

describe('countTasks', () => {
  const fake = useFakeApi();

  /** Creates a task of Acme. */
  const createTask = (task: { title: string; status?: TaskStatus }) =>
    fake.drive('POST', '/__tasks', task);

  it('gives back how many tasks there are, in all and by status', async () => {
    await createTask({ title: 'Escrever o relatório' });
    await createTask({ title: 'Pagar contas' });
    await createTask({ title: 'Preparar a apresentação', status: 'doing' });
    await createTask({ title: 'Revisar relatório', status: 'done' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await countTasks(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({
      ok: true,
      status: 200,
      data: { all: 4, todo: 2, doing: 1, done: 1 },
    });
  });

  it('counts only the tasks with the search in the title', async () => {
    await createTask({ title: 'Escrever o relatório' });
    await createTask({ title: 'Pagar contas' });
    await createTask({ title: 'Revisar relatório', status: 'done' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await countTasks(api, FAKE_ORGANIZATION.id, { q: 'relat' });

    expect(answer.ok && answer.data).toEqual({
      all: 2,
      todo: 1,
      doing: 0,
      done: 1,
    });
  });

  it('gives back the 401 when the API refuses the session', async () => {
    const answer = await countTasks(fake.client(), FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('gives back the 403 email_unverified of an account not verified', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await countTasks(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/email_unverified' },
    });
  });

  it('gives back no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await countTasks(api, FAKE_ORGANIZATION.id)).toEqual({ ok: false });
  });
});
