import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  createTask,
  field,
  fieldError,
  formAlert,
  main,
  readTasks,
  requestsTo,
  resetAuth,
  setApiState,
  signIn,
  signUp,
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
const create = (page: Page) =>
  page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true });

/** The creations of a task of Acme the fake API received. */
const creations = async () =>
  (
    await requestsTo(`/api/v1/organizations/${FAKE_ORGANIZATION.id}/tasks`)
  ).filter(({ method }) => method === 'POST');

/** The tasks of Acme, as the fake API keeps them. */
const tasksOfAcme = async () =>
  (await readTasks()).filter(
    ({ organizationId }) => organizationId === FAKE_ORGANIZATION.id,
  );

/** Signs ana in and opens the page that creates a task. */
async function openNewTask(page: Page) {
  await signIn(page);
  await page.goto('/tasks/new');
  await expect(heading(page)).toHaveText('Nova tarefa');
}

test.describe('the creation of a task', () => {
  test('CA-23: creates the task and goes to its page', async ({ page }) => {
    await openNewTask(page);
    expect(await violationsOf(page)).toEqual([]);

    await title(page).fill('  Escrever o relatório  ');
    await description(page).fill('Para a diretoria');
    await status(page).selectOption({ label: 'Em andamento' });
    await dueAt(page).fill('2026-12-24T09:00');
    await create(page).click();

    await expect(
      visibleText(page, 'Tarefa Escrever o relatório criada'),
    ).toBeVisible();
    const tasks = await tasksOfAcme();
    expect(tasks).toHaveLength(1);
    // 09:00 in Brasília, whatever the time zone of the server.
    expect(tasks[0]).toMatchObject({
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      status: 'doing',
      dueAt: '2026-12-24T12:00:00.000Z',
    });
    await expect(page).toHaveURL(
      new RegExp(`^[^?]*/tasks/${tasks[0].id}\\?notice=task-created`),
    );
    await expect(heading(page)).toHaveText('Escrever o relatório');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-24: creates a task with only the title', async ({ page }) => {
    await openNewTask(page);

    await title(page).fill('Ligar para o cliente');
    await create(page).click();

    await expect(
      visibleText(page, 'Tarefa Ligar para o cliente criada'),
    ).toBeVisible();
    expect(await tasksOfAcme()).toMatchObject([
      {
        title: 'Ligar para o cliente',
        status: 'todo',
        description: null,
        dueAt: null,
      },
    ]);
  });

  test('CA-25: refuses a title of spaces, without a call to the API', async ({
    page,
  }) => {
    await openNewTask(page);

    // Of spaces: the browser lets it go, the server does not.
    await title(page).fill('   ');
    await create(page).click();

    await expect(fieldError(page, 'Título')).toHaveText(
      'Informe o título da tarefa',
    );
    expect(await creations()).toEqual([]);
    expect(await tasksOfAcme()).toEqual([]);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-26: refuses the title of another task, keeping the fields', async ({
    page,
  }) => {
    await createTask({ title: 'Escrever o relatório' });
    await openNewTask(page);

    await title(page).fill('Escrever o relatório');
    await description(page).fill('Para a diretoria');
    await status(page).selectOption({ label: 'Concluída' });
    await dueAt(page).fill('2026-12-24T09:00');
    await create(page).click();

    await expect(fieldError(page, 'Título')).toHaveText(
      'Já existe uma tarefa com este título na organização',
    );
    expect(await tasksOfAcme()).toHaveLength(1);
    // What was typed stays in the form.
    await expect(title(page)).toHaveValue('Escrever o relatório');
    await expect(description(page)).toHaveValue('Para a diretoria');
    await expect(chosenStatus(page)).toHaveText('Concluída');
    await expect(dueAt(page)).toHaveValue('2026-12-24T09:00');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('comes from the link of the list', async ({ page }) => {
    await signIn(page);
    await page.goto('/tasks');

    await main(page).getByRole('link', { name: 'Nova tarefa' }).click();

    await expect(page).toHaveURL('/tasks/new');
    await expect(heading(page)).toHaveText('Nova tarefa');
    await expect(
      main(page).getByRole('link', { name: 'Voltar às tarefas' }),
    ).toHaveAttribute('href', '/tasks');
  });

  test('asks for a verified email to create', async ({ page }) => {
    await openNewTask(page);
    await unverifyEmail(ANA);

    await title(page).fill('Escrever o relatório');
    await create(page).click();

    await expect(formAlert(page)).toContainText(
      'Confirme seu email para mudar as tarefas.',
    );
    await expect(
      formAlert(page).getByRole('link', { name: 'Ir para a conta' }),
    ).toHaveAttribute('href', '/account');
    expect(await readTasks()).toEqual([]);
  });

  test('without a session, goes to the login and comes back', async ({
    page,
  }) => {
    await page.goto('/tasks/new');

    await expect(page).toHaveURL(
      `/login?next=${encodeURIComponent('/tasks/new')}`,
    );
  });

  test('tells when the account has no organization', async ({ page }) => {
    // The plain sign-up of the fake API makes no organization.
    await signUp(page);

    await page.goto('/tasks/new');

    await expect(main(page)).toContainText(
      'Você não é membro de nenhuma organização.',
    );
    await expect(
      main(page).getByRole('link', { name: 'Criar organização' }),
    ).toHaveAttribute('href', '/organizations/new');
  });

  test('shows the title of the notice only as text', async ({ page }) => {
    const { id } = await createTask({ title: 'Escrever o relatório' });
    await signIn(page);

    await page.goto(
      `/tasks/${id}?${new URLSearchParams({ notice: 'task-created', title: '<b>x</b>' })}`,
    );

    await expect(visibleText(page, 'Tarefa <b>x</b> criada')).toBeVisible();
    await expect(main(page).locator('b')).toHaveCount(0);
  });
});
