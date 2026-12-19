import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  createTask,
  dropMember,
  expectBelow,
  field,
  fieldError,
  fillLogin,
  formAlert,
  main,
  membersOf,
  nameAccount,
  openTasks,
  readTasks,
  requestsTo,
  resetAuth,
  setApiState,
  signIn,
  signUpWithoutOrganization,
  storeTheme,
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
const dueDay = (page: Page) => field(page, 'Prazo');
const dueTime = (page: Page) => field(page, 'Hora');
const create = (page: Page) =>
  page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true });
const option = (page: Page, name: string) =>
  page.getByRole('option', { name, exact: true });
/** The choice the field of `label` shows. */
const chosen = (page: Page, label: string) =>
  field(page, label).locator('[data-slot="select-value"]');

/**
 * Opens the list of the field of `label`. Before React takes the page
 * over, a click does nothing: clicks again.
 */
async function openSelect(page: Page, label: string) {
  await expect(async () => {
    await field(page, label).click();
    await expect(page.getByRole('listbox')).toBeVisible({ timeout: 1_000 });
  }).toPass();
}

/** Chooses `name` in the field of `label`. */
async function choose(page: Page, label: string, name: string) {
  await openSelect(page, label);
  await option(page, name).click();
  await expect(chosen(page, label)).toHaveText(name);
}

/** Opens the calendar of the due date, as `openSelect()`. */
async function openCalendar(page: Page) {
  await expect(async () => {
    await dueDay(page).click();
    await expect(page.getByRole('grid')).toBeVisible({ timeout: 1_000 });
  }).toPass();
}

/** Chooses the day `day` of December 2027 in the calendar of the due date. */
async function chooseDay(page: Page, day: number) {
  await openCalendar(page);
  await page
    .getByRole('grid')
    .getByRole('button', { name: new RegExp(`\\b${day} de dezembro de 2027`) })
    .click();
  await expect(dueDay(page)).toHaveText(`${day}/12/2027`);
}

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

/**
 * Signs ana in and opens the page that creates a task, on 20/12/2027 in
 * the browser: the calendar opens on December 2027.
 */
async function openNewTask(page: Page) {
  await page.clock.setFixedTime(new Date('2027-12-20T12:00:00-03:00'));
  await signIn(page);
  await page.goto('/tasks/new');
  await expect(heading(page)).toHaveText('Nova tarefa');
  await expect(create(page)).toBeVisible();
}

// The option of bia, without a name: "Sem nome", and her email.
const BIA_OPTION = `Sem nome ${BIA}`;

/** The id of the account of bia, a member of Acme. */
const biaId = async () =>
  (await membersOf(FAKE_ORGANIZATION.id)).find(({ email }) => email === BIA)!
    .userId;

test.describe('the creation of a task', () => {
  test('CA-17: creates with the assignee and a day with no time', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await openNewTask(page);

    await title(page).fill('Escrever o relatório');
    await choose(page, 'Responsável', BIA_OPTION);
    await chooseDay(page, 24);
    await create(page).click();

    await expect(
      visibleText(page, 'Tarefa Escrever o relatório criada'),
    ).toBeVisible();
    const tasks = await tasksOfAcme();
    expect(tasks).toHaveLength(1);
    // 23:59 of Brasília: the end of the day.
    expect(tasks[0]).toMatchObject({
      title: 'Escrever o relatório',
      assignee: { id: await biaId(), email: BIA },
      dueAt: '2027-12-25T02:59:00.000Z',
    });
    await expect(page).toHaveURL(
      new RegExp(`^[^?]*/tasks/${tasks[0].id}\\?notice=task-created`),
    );
  });

  test('CA-18: creates with a day and a time', async ({ page }) => {
    await openNewTask(page);

    await title(page).fill('Escrever o relatório');
    await chooseDay(page, 24);
    await dueTime(page).fill('09:00');
    await create(page).click();

    await expect(
      visibleText(page, 'Tarefa Escrever o relatório criada'),
    ).toBeVisible();
    // 09:00 in Brasília, whatever the time zone of the server.
    expect(await tasksOfAcme()).toMatchObject([
      { dueAt: '2027-12-24T12:00:00.000Z' },
    ]);
  });

  test('CA-19: offers no assignee and each member, no assignee chosen', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await nameAccount(ANA, 'Ana Souza');
    await openNewTask(page);

    await expect(chosen(page, 'Responsável')).toHaveText('Sem responsável');
    await openSelect(page, 'Responsável');

    // Each member by the name, or "Sem nome", with the email below it.
    await expect(page.getByRole('option')).toHaveText([
      'Sem responsável',
      `Ana Souza ${ANA}`,
      BIA_OPTION,
    ]);
    await expectBelow(
      option(page, BIA_OPTION).getByText('Sem nome'),
      option(page, BIA_OPTION).getByText(BIA),
    );
    await expect(option(page, 'Sem responsável')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    // The choice shows the name and the email on one line.
    await option(page, `Ana Souza ${ANA}`).click();

    await expect(chosen(page, 'Responsável')).toHaveText(`Ana Souza ${ANA}`);
    const [chosenName, chosenEmail] = await Promise.all([
      chosen(page, 'Responsável').getByText('Ana Souza').boundingBox(),
      chosen(page, 'Responsável').getByText(ANA).boundingBox(),
    ]);
    expect(chosenEmail!.y).toBe(chosenName!.y);
  });

  test('creates the task with every field and goes to its page', async ({
    page,
  }) => {
    await openNewTask(page);
    expect(await violationsOf(page)).toEqual([]);

    await title(page).fill('  Escrever o relatório  ');
    await description(page).fill('Para a diretoria');
    await choose(page, 'Status', 'Em andamento');
    await chooseDay(page, 24);
    await dueTime(page).fill('09:00');
    await create(page).click();

    await expect(
      visibleText(page, 'Tarefa Escrever o relatório criada'),
    ).toBeVisible();
    const tasks = await tasksOfAcme();
    expect(tasks).toHaveLength(1);
    expect(tasks[0]).toMatchObject({
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      status: 'doing',
      assignee: null,
      dueAt: '2027-12-24T12:00:00.000Z',
    });
    await expect(page).toHaveURL(
      new RegExp(`^[^?]*/tasks/${tasks[0].id}\\?notice=task-created`),
    );
    await expect(heading(page)).toHaveText('Escrever o relatório');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('creates a task with only the title', async ({ page }) => {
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
        assignee: null,
        dueAt: null,
      },
    ]);
  });

  test('refuses a title of spaces, without a call to the API', async ({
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

  test('refuses a time with no day, without a call to the API', async ({
    page,
  }) => {
    await openNewTask(page);

    await title(page).fill('Escrever o relatório');
    await dueTime(page).fill('09:00');
    await create(page).click();

    await expect(fieldError(page, 'Prazo')).toHaveText(
      'Informe um prazo válido',
    );
    // The time typed stays, for the day to be chosen next to it.
    await expect(dueTime(page)).toHaveValue('09:00');
    expect(await creations()).toEqual([]);
  });

  test('refuses the title of another task, keeping the fields', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await createTask({ title: 'Escrever o relatório' });
    await openNewTask(page);

    await title(page).fill('Escrever o relatório');
    await description(page).fill('Para a diretoria');
    await choose(page, 'Status', 'Concluída');
    await choose(page, 'Responsável', BIA_OPTION);
    await chooseDay(page, 24);
    await dueTime(page).fill('09:00');
    await create(page).click();

    await expect(fieldError(page, 'Título')).toHaveText(
      'Já existe uma tarefa com este título na organização',
    );
    expect(await tasksOfAcme()).toHaveLength(1);
    // What was typed and chosen stays in the form.
    await expect(title(page)).toHaveValue('Escrever o relatório');
    await expect(description(page)).toHaveValue('Para a diretoria');
    await expect(chosen(page, 'Status')).toHaveText('Concluída');
    await expect(chosen(page, 'Responsável')).toHaveText(BIA_OPTION);
    await expect(dueDay(page)).toHaveText('24/12/2027');
    await expect(dueTime(page)).toHaveValue('09:00');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('refuses an assignee that left the organization, on its field', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await openNewTask(page);
    // Bia leaves after the page opened: the field still offers her.
    await dropMember(FAKE_ORGANIZATION.id, BIA);

    await title(page).fill('Escrever o relatório');
    await choose(page, 'Responsável', BIA_OPTION);
    await create(page).click();

    await expect(fieldError(page, 'Responsável')).toHaveText(
      'Escolha um membro da organização',
    );
    await expect(formAlert(page)).toContainText(
      'Responsável: Escolha um membro da organização',
    );
    expect(await tasksOfAcme()).toEqual([]);
    expect(await violationsOf(page)).toEqual([]);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`has no violation with the lists open, in the ${theme} theme`, async ({
      page,
    }) => {
      await storeTheme(page, theme);
      await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
      await openNewTask(page);
      expect(await violationsOf(page)).toEqual([]);

      await openSelect(page, 'Responsável');
      expect(await violationsOf(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.getByRole('listbox')).toBeHidden();

      await openCalendar(page);
      expect(await violationsOf(page)).toEqual([]);
    });
  }

  test('comes from the link of the list', async ({ page }) => {
    // With no task, the first use shows "Criar a primeira tarefa" instead.
    await createTask({ title: 'Escrever o relatório' });
    await signIn(page);
    await openTasks(page);

    await main(page).getByRole('link', { name: 'Nova tarefa' }).click();

    await expect(page).toHaveURL('/tasks/new');
    await expect(heading(page)).toHaveText('Nova tarefa');
    // The way back to the list: the breadcrumb.
    await expect(
      main(page)
        .getByRole('navigation', { name: 'Trilha de navegação' })
        .getByRole('link', { name: 'Tarefas', exact: true }),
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

  test('tells when the account has no organization, with no form', async ({
    page,
  }) => {
    await signUpWithoutOrganization(page);

    await page.goto('/tasks/new');

    await expect(main(page)).toContainText(
      'Você não é membro de nenhuma organização.',
    );
    await expect(
      main(page).getByRole('link', { name: 'Criar organização' }),
    ).toHaveAttribute('href', '/organizations/new');
    await expect(create(page)).toHaveCount(0);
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

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-20: asks for JavaScript', async ({ page }) => {
    // Not `signIn()`: without JavaScript, what is streamed stays hidden.
    await page.goto('/login');
    await fillLogin(page, ANA);
    await expect(page).toHaveURL('/account');

    await page.goto('/tasks/new');

    // No axe here: it runs as a script in the page.
    await expect(
      visibleText(
        page,
        'Para criar uma tarefa, ligue o JavaScript do navegador.',
      ),
    ).toBeVisible();
    await expect(create(page)).toHaveCount(0);
  });
});
