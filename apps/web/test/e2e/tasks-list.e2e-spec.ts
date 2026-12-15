import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  createTask,
  endSessions,
  fillLogin,
  header,
  main,
  resetAuth,
  setApiState,
  signIn,
  signUp,
  unverifyEmail,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const table = (page: Page) => main(page).getByRole('table');
// The rows of the tasks, without the one of the headers.
const rows = (page: Page) => table(page).locator('tbody tr');
const newTask = (page: Page) =>
  main(page).getByRole('link', { name: 'Nova tarefa' });

test.describe('the list of the tasks', () => {
  test('CA-08: the table shows the title, the status, the assignee, the due date and the author', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const report = await createTask({
      title: 'Escrever o relatório',
      status: 'todo',
      assignee: BIA,
      // 23:59 in Brasília: only the date.
      dueAt: '2026-12-25T02:59:00.000Z',
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);

    await page.goto('/tasks');

    await expect(table(page).getByRole('columnheader')).toHaveText([
      'Título',
      'Status',
      'Responsável',
      'Prazo',
      'Autor',
    ]);
    await expect(rows(page)).toHaveCount(1);
    const cells = rows(page).nth(0).getByRole('cell');
    await expect(
      cells.nth(0).getByRole('link', { name: 'Escrever o relatório' }),
    ).toHaveAttribute('href', `/tasks/${report.id}`);
    await expect(cells.nth(1)).toHaveText('A fazer');
    await expect(cells.nth(2).locator('[data-slot=avatar]')).toHaveText('B');
    await expect(cells.nth(2)).toContainText(BIA);
    await expect(cells.nth(3)).toHaveText('24/12/2026');
    await expect(cells.nth(4)).toContainText(ANA);
    expect(await violationsOf(page)).toEqual([]);

    // The whole email, in a tooltip inside the page.
    await cells.nth(2).getByText(BIA).hover();

    // The popup of Base UI has no role: found by its slot, as in the shell.
    await expect(
      main(page).locator('[data-slot="tooltip-content"]'),
    ).toHaveText(BIA);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('lists the tasks of the active organization, the newest first', async ({
    page,
  }) => {
    const report = await createTask({
      title: 'Escrever o relatório',
      status: 'todo',
      dueAt: '2026-12-24T12:00:00.000Z',
    });
    const contract = await createTask({
      title: 'Revisar contrato',
      status: 'done',
    });
    await signIn(page);

    await page.goto('/tasks');

    await expect(
      main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' }),
    ).toBeVisible();
    await expect(rows(page)).toHaveCount(2);
    await expect(rows(page).nth(0)).toContainText('Revisar contrato');
    await expect(rows(page).nth(0)).toContainText('Concluída');
    await expect(rows(page).nth(0)).toContainText('Sem responsável');
    // No due date: a dash, and no date at all.
    await expect(rows(page).nth(0)).toContainText('—');
    await expect(rows(page).nth(0)).not.toContainText(/\d{2}\/\d{2}\/\d{4}/);
    await expect(rows(page).nth(0).locator('time')).toHaveCount(0);
    await expect(rows(page).nth(1)).toContainText('Escrever o relatório');
    await expect(rows(page).nth(1)).toContainText('A fazer');
    await expect(rows(page).nth(1)).toContainText('24/12/2026 09:00');
    await expect(
      main(page).getByRole('link', { name: 'Escrever o relatório' }),
    ).toHaveAttribute('href', `/tasks/${report.id}`);
    await expect(
      main(page).getByRole('link', { name: 'Revisar contrato' }),
    ).toHaveAttribute('href', `/tasks/${contract.id}`);
    await expect(newTask(page)).toHaveAttribute('href', '/tasks/new');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-12: the first use, with no task, invites to create one', async ({
    page,
  }) => {
    await signIn(page);

    await page.goto('/tasks');

    await expect(main(page)).toContainText('Nenhuma tarefa ainda');
    await expect(newTask(page)).toHaveCount(1);
    await expect(newTask(page)).toHaveAttribute('href', '/tasks/new');
    await expect(main(page).getByRole('table')).toHaveCount(0);
    await expect(main(page).getByRole('tab')).toHaveCount(0);
    await expect(
      main(page).getByRole('searchbox', { name: 'Buscar tarefas' }),
    ).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);

    await newTask(page).click();

    await expect(page).toHaveURL('/tasks/new');
  });

  test('tells when the account has no organization', async ({ page }) => {
    // The plain sign-up of the fake API makes no organization.
    await signUp(page);

    await page.goto('/tasks');

    await expect(main(page)).toContainText(
      'Você não é membro de nenhuma organização.',
    );
    await expect(
      main(page).getByRole('link', { name: 'Criar organização' }),
    ).toHaveAttribute('href', '/organizations/new');
  });

  test('asks an account not verified to confirm its email', async ({
    page,
  }) => {
    await createTask({ title: 'Escrever o relatório' });
    await unverifyEmail(ANA);
    await signIn(page);

    await page.goto('/tasks');

    await expect(main(page)).toContainText(
      'Confirme seu email para ver as tarefas.',
    );
    await expect(
      main(page).getByRole('link', { name: 'Ir para a conta' }),
    ).toHaveAttribute('href', '/account');
    await expect(main(page).getByRole('table')).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('goes to the login and comes back', async ({ page }) => {
    await page.goto('/tasks');

    await expect(page).toHaveURL('/login?next=%2Ftasks');

    await fillLogin(page, ANA);

    await expect(page).toHaveURL('/tasks');
    await expect(header(page)).toContainText(ANA);
    await expect(
      main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' }),
    ).toBeVisible();
  });

  test('with a session the API refused, goes to the login', async ({
    page,
  }) => {
    await signIn(page);
    await endSessions();

    await page.goto('/tasks');

    await expect(page).toHaveURL('/login?next=%2Ftasks');
  });
});
