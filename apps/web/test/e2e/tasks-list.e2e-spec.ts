import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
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

const items = (page: Page) => main(page).getByRole('listitem');
const newTask = (page: Page) =>
  main(page).getByRole('link', { name: 'Nova tarefa' });

test.describe('the list of the tasks', () => {
  test('CA-13: lists the tasks of the active organization', async ({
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
    await expect(items(page)).toHaveCount(2);
    await expect(items(page).nth(0)).toContainText('Escrever o relatório');
    await expect(items(page).nth(0)).toContainText('A fazer');
    await expect(items(page).nth(0)).toContainText('24/12/2026 09:00');
    await expect(items(page).nth(1)).toContainText('Revisar contrato');
    await expect(items(page).nth(1)).toContainText('Concluída');
    // No due date: no date at all.
    await expect(items(page).nth(1)).not.toContainText(/\d{2}\/\d{2}\/\d{4}/);
    await expect(items(page).nth(1).locator('time')).toHaveCount(0);
    await expect(
      main(page).getByRole('link', { name: 'Escrever o relatório' }),
    ).toHaveAttribute('href', `/tasks/${report.id}`);
    await expect(
      main(page).getByRole('link', { name: 'Revisar contrato' }),
    ).toHaveAttribute('href', `/tasks/${contract.id}`);
    await expect(newTask(page)).toHaveAttribute('href', '/tasks/new');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-14: tells when the organization has no task', async ({ page }) => {
    await signIn(page);

    await page.goto('/tasks');

    await expect(main(page)).toContainText('Nenhuma tarefa nesta organização.');
    await expect(items(page)).toHaveCount(0);
    await expect(newTask(page)).toHaveAttribute('href', '/tasks/new');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-15: tells when the account has no organization', async ({
    page,
  }) => {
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

  test('CA-20: asks an account not verified to confirm its email', async ({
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
    await expect(items(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-22: goes to the login and comes back', async ({ page }) => {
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
