import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  chooseOption,
  chosenOption,
  createOrganization,
  createTask,
  type CreateTaskOptions,
  deleteTaskBehind,
  dropMember,
  field,
  fieldError,
  formAlert,
  main,
  openDueCalendar,
  readTasks,
  requestsTo,
  resetAuth,
  setApiState,
  signIn,
  taskDescription,
  unverifyEmail,
  violationsOf,
  visibleText,
  yesterday,
  successToast,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

// The option of bia, without a name: "Sem nome", and her email.
const BIA_OPTION = `Sem nome ${BIA}`;

const heading = (page: Page) => main(page).getByRole('heading', { level: 1 });
const title = (page: Page) => field(page, 'Título');
const description = (page: Page) => field(page, 'Descrição');
const dueDay = (page: Page) => field(page, 'Prazo');
const dueTime = (page: Page) => field(page, 'Hora');
const save = (page: Page) =>
  main(page).getByRole('button', { name: 'Salvar', exact: true });
const cancel = (page: Page) =>
  main(page).getByRole('link', { name: 'Cancelar', exact: true });
const editLink = (page: Page) =>
  main(page).getByRole('link', { name: 'Editar', exact: true });

/** What the summary of the task to read shows for the term `term`. */
const summary = (page: Page, term: string) =>
  main(page).locator('dt', { hasText: term }).locator('+ dd');

/** The task is shown to read: no field of a form in the page. */
async function expectReading(page: Page) {
  await expect(summary(page, 'Status')).toBeVisible();
  await expect(main(page).getByRole('textbox')).toHaveCount(0);
  await expect(main(page).getByRole('combobox')).toHaveCount(0);
}

/** The changes of the task of `id` the fake API received. */
const changesOf = async (id: string) =>
  (
    await requestsTo(
      `/api/v1/organizations/${FAKE_ORGANIZATION.id}/tasks/${id}`,
    )
  ).filter(({ method }) => method === 'PATCH');

const taskOf = async (id: string) =>
  (await readTasks()).find((task) => task.id === id);

/** Creates the task, signs ana in and opens its form. Its id. */
async function openForm(page: Page, task: CreateTaskOptions): Promise<string> {
  const { id } = await createTask(task);
  await signIn(page);
  await page.goto(`/tasks/${id}?edit=1`);
  await expect(title(page)).toHaveValue(task.title);
  // The calendar opens once React has taken the form over. Before that, it
  // may put the description of the server back in the middle of a `fill()`.
  await openDueCalendar(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('grid')).toHaveCount(0);
  return id;
}

test.describe('the page of a task', () => {
  test('CA-21: shows the task to read, with Editar and Excluir', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const { id } = await createTask({
      title: 'Escrever o relatório',
      description: 'Até sexta',
      status: 'doing',
      assignee: BIA,
      dueAt: '2027-12-24T12:00:00.000Z',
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
    await expectReading(page);
    await expect(summary(page, 'Status')).toHaveText('Em andamento');
    await expect(summary(page, 'Responsável')).toContainText(BIA);
    // 24/12/2027 09:00, in Brasília; not overdue on a day before it.
    await expect(summary(page, 'Prazo')).toContainText('24/12/2027 09:00');
    await expect(taskDescription(page)).toHaveText('Até sexta');
    await expect(summary(page, 'Autor')).toContainText(ANA);
    await expect(summary(page, 'Criada em')).toHaveText('01/12/2026 09:00');
    await expect(editLink(page)).toHaveAttribute('href', `/tasks/${id}?edit=1`);
    await expect(
      main(page).getByRole('button', { name: 'Excluir', exact: true }),
    ).toBeVisible();
    // The way back to the list: the breadcrumb.
    await expect(
      main(page)
        .getByRole('navigation', { name: 'Trilha de navegação' })
        .getByRole('link', { name: 'Tarefas', exact: true }),
    ).toHaveAttribute('href', '/tasks');
    expect(await violationsOf(page)).toEqual([]);

    // Straight from the URL, the same page.
    await page.goto(`/tasks/${id}`);

    await expect(heading(page)).toHaveText('Escrever o relatório');
    await expect(summary(page, 'Prazo')).toContainText('24/12/2027 09:00');
  });

  test('shows what the task does not have', async ({ page }) => {
    const { id } = await createTask({ title: 'Ligar para o cliente' });
    await signIn(page);

    await page.goto(`/tasks/${id}`);

    await expect(summary(page, 'Responsável')).toHaveText('Sem responsável');
    await expect(summary(page, 'Prazo')).toHaveText('—');
    await expect(taskDescription(page)).toHaveText('Sem descrição');
  });

  test('marks the due date that passed', async ({ page }) => {
    // The clock of the server is the real one: a due date of yesterday.
    const { id } = await createTask({
      title: 'Escrever o relatório',
      dueAt: yesterday(),
    });
    await signIn(page);

    await page.goto(`/tasks/${id}`);

    await expect(summary(page, 'Prazo')).toContainText('Vencido');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('does not find the task of another organization', async ({ page }) => {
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
  test('CA-22: edits and saves, back to the task to read', async ({ page }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const { id } = await createTask({
      title: 'Escrever o relatório',
      status: 'todo',
    });
    await signIn(page);
    await page.goto(`/tasks/${id}`);

    await editLink(page).click();
    await expect(page).toHaveURL(`/tasks/${id}?edit=1`);
    await expect(
      main(page).getByRole('button', { name: 'Excluir', exact: true }),
    ).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
    await chooseOption(page, 'Status', 'Concluída');
    await chooseOption(page, 'Responsável', BIA_OPTION);
    await save(page).click();

    await expect(page).toHaveURL(`/tasks/${id}`);
    await expect(successToast(page)).toHaveText('Tarefa salva');
    await expectReading(page);
    await expect(summary(page, 'Status')).toHaveText('Concluída');
    await expect(summary(page, 'Responsável')).toContainText(BIA);
    expect(await taskOf(id)).toMatchObject({
      status: 'done',
      assignee: { email: BIA },
    });
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-23: cancels the edition, with no change', async ({ page }) => {
    const id = await openForm(page, { title: 'Escrever o relatório' });

    await title(page).fill('Outro título');
    await cancel(page).click();

    await expect(page).toHaveURL(`/tasks/${id}`);
    await expectReading(page);
    await expect(heading(page)).toHaveText('Escrever o relatório');
    expect(await changesOf(id)).toEqual([]);
    expect(await taskOf(id)).toMatchObject({ title: 'Escrever o relatório' });
  });

  test('CA-24: takes the assignee out', async ({ page }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const id = await openForm(page, {
      title: 'Escrever o relatório',
      assignee: BIA,
    });
    await expect(chosenOption(page, 'Responsável')).toHaveText(BIA_OPTION);

    await chooseOption(page, 'Responsável', 'Sem responsável');
    await save(page).click();

    await expect(page).toHaveURL(`/tasks/${id}`);
    await expect(summary(page, 'Responsável')).toHaveText('Sem responsável');
    expect(await taskOf(id)).toMatchObject({ assignee: null });
  });

  test('keeps the assignee when another field changes', async ({ page }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const id = await openForm(page, {
      title: 'Escrever o relatório',
      assignee: BIA,
    });

    // The field shows the assignee of now, and the save sends it again.
    await expect(chosenOption(page, 'Responsável')).toHaveText(BIA_OPTION);
    await title(page).fill('Escrever o relatório anual');
    await save(page).click();

    await expect(page).toHaveURL(`/tasks/${id}`);
    expect(await taskOf(id)).toMatchObject({
      title: 'Escrever o relatório anual',
      assignee: { email: BIA },
    });
  });

  test('refuses the title of another task, in the form', async ({ page }) => {
    await createTask({ title: 'A' });
    const id = await openForm(page, { title: 'B', description: 'Da B' });

    await title(page).fill('A');
    await chooseOption(page, 'Status', 'Em andamento');
    await save(page).click();

    await expect(fieldError(page, 'Título')).toHaveText(
      'Já existe uma tarefa com este título na organização',
    );
    expect(await taskOf(id)).toMatchObject({ title: 'B', status: 'todo' });
    // What was typed stays in the form.
    await expect(title(page)).toHaveValue('A');
    await expect(description(page)).toHaveValue('Da B');
    await expect(chosenOption(page, 'Status')).toHaveText('Em andamento');
    await expect(heading(page)).toHaveText('B');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('does not erase the description or the due date', async ({ page }) => {
    // At 23:59 of Brasília: a due date with no time, which the calendar
    // alone empties.
    const id = await openForm(page, {
      title: 'A',
      description: 'X',
      dueAt: '2027-12-25T02:59:00.000Z',
    });
    await expect(dueDay(page)).toHaveText('24/12/2027');
    await expect(dueTime(page)).toHaveValue('');

    await description(page).fill('');
    // The day chosen, chosen again, empties the field.
    await openDueCalendar(page);
    await page
      .getByRole('grid')
      .getByRole('button', { name: /\b24 de dezembro de 2027/ })
      .click();
    await expect(dueDay(page)).toHaveText('Escolha uma data');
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
      dueAt: '2027-12-25T02:59:00.000Z',
    });
    expect(await violationsOf(page)).toEqual([]);
  });

  test('saves a task that has no description and no due date', async ({
    page,
  }) => {
    const id = await openForm(page, { title: 'Ligar para o cliente' });
    await expect(description(page)).toHaveValue('');
    await expect(dueDay(page)).toHaveText('Escolha uma data');

    await chooseOption(page, 'Status', 'Em andamento');
    await save(page).click();

    await expect(visibleText(page, 'Tarefa salva')).toBeVisible();
    expect(await changesOf(id)).toHaveLength(1);
    expect(await taskOf(id)).toMatchObject({
      status: 'doing',
      description: null,
      dueAt: null,
    });
  });

  test('saves a new description and a new time', async ({ page }) => {
    const id = await openForm(page, {
      title: 'Escrever o relatório',
      description: 'Para a diretoria',
      dueAt: '2027-12-24T12:00:00.000Z',
    });
    await expect(dueDay(page)).toHaveText('24/12/2027');
    await expect(dueTime(page)).toHaveValue('09:00');

    await description(page).fill('Para o conselho\nAté sexta');
    await dueTime(page).fill('18:30');
    await save(page).click();

    await expect(visibleText(page, 'Tarefa salva')).toBeVisible();
    // 18:30 in Brasília, whatever the time zone of the server.
    expect(await taskOf(id)).toMatchObject({
      // The line break as typed, not the `\r\n` of the form.
      description: 'Para o conselho\nAté sexta',
      dueAt: '2027-12-24T21:30:00.000Z',
    });
    await expect(taskDescription(page)).toHaveText(
      'Para o conselho\nAté sexta',
    );
    await expect(summary(page, 'Prazo')).toContainText('24/12/2027 18:30');
  });

  test('refuses an empty title, without a call to the API', async ({
    page,
  }) => {
    const id = await openForm(page, { title: 'Escrever o relatório' });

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

  test('refuses an assignee that left the organization, on its field', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const id = await openForm(page, { title: 'Escrever o relatório' });
    // Bia leaves after the form opened: the field still offers her.
    await dropMember(FAKE_ORGANIZATION.id, BIA);

    await chooseOption(page, 'Responsável', BIA_OPTION);
    await save(page).click();

    await expect(fieldError(page, 'Responsável')).toHaveText(
      'Escolha um membro da organização',
    );
    expect(await taskOf(id)).toMatchObject({ assignee: null });
  });

  test('asks for a verified email to save', async ({ page }) => {
    const id = await openForm(page, { title: 'Escrever o relatório' });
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
    const id = await openForm(page, { title: 'Escrever o relatório' });
    await deleteTaskBehind(id);

    await title(page).fill('Escrever o relatório anual');
    await save(page).click();

    await expect(formAlert(page)).toContainText('A tarefa não existe mais.');
  });
});
