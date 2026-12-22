import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { searchTasks } from './search-tasks.api';

describe('searchTasks', () => {
  const fake = useFakeApi();

  /** Creates a task of Acme; its id. */
  const createTask = async (title: string) =>
    ((await fake.drive('POST', '/__tasks', { title })) as { id: string }).id;

  it('gives back the tasks with the text in the title, the newest first', async () => {
    const contract = await createTask('Revisar contrato do fornecedor');
    await createTask('Agendar reunião');
    const renewal = await createTask('Renovar o contrato');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await searchTasks(api, FAKE_ORGANIZATION.id, 'contr');

    expect(answer).toEqual({
      ok: true,
      status: 200,
      data: {
        items: [
          expect.objectContaining({
            id: renewal,
            title: 'Renovar o contrato',
          }),
          expect.objectContaining({
            id: contract,
            title: 'Revisar contrato do fornecedor',
          }),
        ],
        nextCursor: null,
      },
    });
  });

  it('asks for the text and five tasks at most', async () => {
    for (let n = 1; n <= 7; n++) await createTask(`Relatório ${n}`);
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await searchTasks(api, FAKE_ORGANIZATION.id, 'relatório');

    expect(answer.ok && answer.data.items).toHaveLength(5);
    expect(answer.ok && answer.data.nextCursor).not.toBeNull();
    const { requests } = (await fake.drive('GET', '/__auth')) as {
      requests: { method: string; path: string }[];
    };
    expect(requests).toContainEqual(
      expect.objectContaining({
        method: 'GET',
        path: `/api/v1/organizations/${FAKE_ORGANIZATION.id}/tasks`,
      }),
    );
  });

  it('gives back the 401 when the API refuses the session', async () => {
    const answer = await searchTasks(fake.client(), FAKE_ORGANIZATION.id, 'a');

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('gives back no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    expect(await searchTasks(api, FAKE_ORGANIZATION.id, 'a')).toEqual({
      ok: false,
    });
  });
});
