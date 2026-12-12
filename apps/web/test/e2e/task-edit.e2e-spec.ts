import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  createOrganization,
  createTask,
  type CreateTaskOptions,
  deleteTaskBehind,
  field,
  fieldError,
  formAlert,
  main,
  readTasks,
  requestsTo,
  resetAuth,
  setApiState,
  signIn,
  unverifyEmail,
  violationsOf,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const heading = (page: Page) => main(page).getByRole('heading', { level: 1 });
const title = (page: Page) => field(page, 'Título');
const description = (page: Page) => field(page, 'Descrição');
const status = (page: Page) => field(page, 'Status');
const dueAt = (page: Page) => field(page, 'Prazo');
const chosenStatus = (page: Page) => status(page).locator('option:checked');
const save = (page: Page) =>
  page.getByRole('button', { name: 'Salvar tarefa' }).filter({ visible: true });

/** The changes of the task of `id` the fake API received. */
const changesOf = async (id: string) =>
  (
    await requestsTo(
      `/api/v1/organizations/${FAKE_ORGANIZATION.id}/tasks/${id}`,
    )
  ).filter(({ method }) => method === 'PATCH');

const taskOf = async (id: string) =>
  (await readTasks()).find((task) => task.id === id);

/** Creates the task, signs ana in and opens the page of it. Its id. */
async function openTask(page: Page, task: CreateTaskOptions): Promise<string> {
  const { id } = await createTask(task);
  await signIn(page);
  await page.goto(`/tasks/${id}`);
  await expect(title(page)).toHaveValue(task.title);
  return id;
}

test.describe('the page of a task', () => {
  test('CA-27: shows the task, in its form', async ({ page }) => {
    const { id } = await createTask({
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      status: 'doing',
      dueAt: '2026-12-24T12:00:00.000Z',
      createdAt: '2026-12-01T12:00:00.000Z',
    });
    await signIn(page);

    // From the list, by the title of the task.
    await page.goto('/tasks');
    await main(page)
      .getByRole('link', { name: 'Escrever o relatório' })
      .click();

    await expect(page).toHaveURL(`/tasks/${id}`);
    await expect(heading(page)).toHaveText('Escrever o relatório');
    await expect(title(page)).toHaveValue('Escrever o relatório');
    await expect(description(page)).toHaveValue('Para a diretoria');
    await expect(status(page)).toHaveValue('doing');
    await expect(chosenStatus(page)).toHaveText('Em andamento');
    // 24/12/2026 09:00, in Brasília.
    await expect(dueAt(page)).toHaveValue('2026-12-24T09:00');
    await expect(visibleText(page, 'Criada em 01/12/2026 09:00')).toBeVisible();
    await expect(
      main(page).getByRole('link', { name: 'Voltar às tarefas' }),
    ).toHaveAttribute('href', '/tasks');
    expect(await violationsOf(page)).toEqual([]);

    // Straight from the URL, the same page.
    await page.goto(`/tasks/${id}`);

    await expect(heading(page)).toHaveText('Escrever o relatório');
    await expect(dueAt(page)).toHaveValue('2026-12-24T09:00');
  });

  test('CA-28: does not find the task of another organization', async ({
    page,
  }) => {
    const globex = await createOrganization('Globex', [
      { email: ANA, role: 'member' },
    ]);
    const { id } = await createTask({
      title: 'Da Globex',
      organizationId: globex,
    });
    // The dialog of the login chooses the first, the oldest: Acme.
    await signIn(page);

    await page.goto(`/tasks/${id}`);

    await expect(heading(page)).toHaveText('Tarefa não encontrada');
    await expect(
      main(page).getByRole('link', { name: 'Ver as tarefas' }),
    ).toHaveAttribute('href', '/tasks');
    await expect(main(page)).not.toContainText('Da Globex');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('does not find a task whose id is not one', async ({ page }) => {
    await signIn(page);

    await page.goto('/tasks/abc');

    await expect(heading(page)).toHaveText('Tarefa não encontrada');
  });

  test('without a session, goes to the login and comes back', async ({
    page,
  }) => {
    const { id } = await createTask({ title: 'Escrever o relatório' });

    await page.goto(`/tasks/${id}`);

    await expect(page).toHaveURL(
      `/login?next=${encodeURIComponent(`/tasks/${id}`)}`,
    );
  });

  test('asks an account not verified to confirm its email', async ({
    page,
  }) => {
    const { id } = await createTask({ title: 'Escrever o relatório' });
    await unverifyEmail(ANA);
    await signIn(page);

    await page.goto(`/tasks/${id}`);

    await expect(main(page)).toContainText(
      'Confirme seu email para ver as tarefas.',
    );
    await expect(
      main(page).getByRole('link', { name: 'Ir para a conta' }),
    ).toHaveAttribute('href', '/account');
  });

  test('tells when the API does not answer', async ({ page }) => {
    const { id } = await createTask({ title: 'Escrever o relatório' });
    await signIn(page);
    await setApiState('offline');

    await page.goto(`/tasks/${id}`);

    await expect(main(page)).toContainText(
      'Não foi possível carregar a tarefa. Tente de novo em instantes.',
    );
  });
});

test.describe('the edition of a task', () => {
  test('CA-29: saves the title and the status', async ({ page }) => {
    const id = await openTask(page, {
      title: 'Escrever o relatório',
      status: 'todo',
    });

    await title(page).fill('Escrever o relatório anual');
    await status(page).selectOption({ label: 'Concluída' });
    await save(page).click();

    await expect(visibleText(page, 'Tarefa salva')).toBeVisible();
    await expect(heading(page)).toHaveText('Escrever o relatório anual');
    expect(await taskOf(id)).toMatchObject({
      title: 'Escrever o relatório anual',
      status: 'done',
    });
    // The form keeps what was saved.
    await expect(title(page)).toHaveValue('Escrever o relatório anual');
    await expect(chosenStatus(page)).toHaveText('Concluída');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-30: refuses the title of another task', async ({ page }) => {
    await createTask({ title: 'A' });
    const id = await openTask(page, { title: 'B', description: 'Da B' });

    await title(page).fill('A');
    await status(page).selectOption({ label: 'Em andamento' });
    await save(page).click();

    await expect(fieldError(page, 'Título')).toHaveText(
      'Já existe uma tarefa com este título na organização',
    );
    expect(await taskOf(id)).toMatchObject({ title: 'B', status: 'todo' });
    // What was typed stays in the form.
    await expect(title(page)).toHaveValue('A');
    await expect(description(page)).toHaveValue('Da B');
    await expect(chosenStatus(page)).toHaveText('Em andamento');
    await expect(heading(page)).toHaveText('B');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-31: does not erase the description or the due date', async ({
    page,
  }) => {
    const id = await openTask(page, {
      title: 'A',
      description: 'X',
      dueAt: '2026-12-24T12:00:00.000Z',
    });

    await description(page).fill('');
    await dueAt(page).fill('');
    await save(page).click();

    await expect(fieldError(page, 'Descrição')).toHaveText(
      'A descrição gravada não pode ser apagada',
    );
    await expect(fieldError(page, 'Prazo')).toHaveText(
      'O prazo gravado não pode ser apagado',
    );
    expect(await changesOf(id)).toEqual([]);
    expect(await taskOf(id)).toMatchObject({
      description: 'X',
      dueAt: '2026-12-24T12:00:00.000Z',
    });
    expect(await violationsOf(page)).toEqual([]);
  });

  test('saves a task that has no description and no due date', async ({
    page,
  }) => {
    const id = await openTask(page, { title: 'Ligar para o cliente' });
    await expect(description(page)).toHaveValue('');
    await expect(dueAt(page)).toHaveValue('');

    await status(page).selectOption({ label: 'Em andamento' });
    await save(page).click();

    await expect(visibleText(page, 'Tarefa salva')).toBeVisible();
    expect(await changesOf(id)).toHaveLength(1);
    expect(await taskOf(id)).toMatchObject({
      status: 'doing',
      description: null,
      dueAt: null,
    });
  });

  test('saves a new description and a new due date', async ({ page }) => {
    const id = await openTask(page, {
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      dueAt: '2026-12-24T12:00:00.000Z',
    });

    await description(page).fill('Para o conselho\nAté sexta');
    await dueAt(page).fill('2026-12-26T18:30');
    await save(page).click();

    await expect(visibleText(page, 'Tarefa salva')).toBeVisible();
    // 18:30 in Brasília, whatever the time zone of the server.
    expect(await taskOf(id)).toMatchObject({
      // The line break as typed, not the `\r\n` of the form.
      description: 'Para o conselho\nAté sexta',
      dueAt: '2026-12-26T21:30:00.000Z',
    });
    await expect(description(page)).toHaveValue('Para o conselho\nAté sexta');
    await expect(dueAt(page)).toHaveValue('2026-12-26T18:30');
  });

  test('refuses an empty title, without a call to the API', async ({
    page,
  }) => {
    const id = await openTask(page, { title: 'Escrever o relatório' });

    await title(page).fill('');
    await save(page).click();

    await expect(fieldError(page, 'Título')).toHaveText(
      'Informe o título da tarefa',
    );

    // Of spaces: the browser lets it go, the server does not.
    await title(page).fill('   ');
    await save(page).click();

    await expect(fieldError(page, 'Título')).toHaveText(
      'Informe o título da tarefa',
    );
    expect(await changesOf(id)).toEqual([]);
  });

  test('asks for a verified email to save', async ({ page }) => {
    const id = await openTask(page, { title: 'Escrever o relatório' });
    await unverifyEmail(ANA);

    await title(page).fill('Escrever o relatório anual');
    await save(page).click();

    await expect(formAlert(page)).toContainText(
      'Confirme seu email para mudar as tarefas.',
    );
    await expect(
      formAlert(page).getByRole('link', { name: 'Ir para a conta' }),
    ).toHaveAttribute('href', '/account');
    expect(await taskOf(id)).toMatchObject({ title: 'Escrever o relatório' });
    expect(await violationsOf(page)).toEqual([]);
  });

  test('tells the task no longer exists', async ({ page }) => {
    const id = await openTask(page, { title: 'Escrever o relatório' });
    await deleteTaskBehind(id);

    await title(page).fill('Escrever o relatório anual');
    await save(page).click();

    await expect(formAlert(page)).toContainText('A tarefa não existe mais.');
  });
});
