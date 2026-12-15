import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
  createTask,
  deleteTaskBehind,
  fillLogin,
  main,
  readTasks,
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

const ENABLE_JAVASCRIPT =
  'Para ver e gerir as tarefas, ligue o JavaScript do navegador.';

/** The section of deleting, of the page in sight. */
const deleteSection = (page: Page) =>
  page
    .getByRole('region', { name: 'Excluir tarefa' })
    .filter({ visible: true });

const confirm = (page: Page) =>
  deleteSection(page).getByRole('button', { name: 'Excluir' });

/** The alert of the page in sight, of the success or of the error. */
const visibleAlert = (page: Page, role: 'status' | 'alert') =>
  main(page).getByRole(role).filter({ visible: true });

const hasTask = async (id: string) =>
  (await readTasks()).some((task) => task.id === id);

/**
 * Creates the task of `title`, signs ana in, opens the page of it and the
 * confirmation of deleting it. Its id.
 */
async function askToDelete(page: Page, title: string): Promise<string> {
  const { id } = await createTask({ title });
  await signIn(page);
  await page.goto(`/tasks/${id}`);
  await deleteSection(page)
    .getByRole('link', { name: 'Excluir tarefa' })
    .click();
  await expect(visibleText(page, `Excluir a tarefa ${title}?`)).toBeVisible();
  return id;
}

test('CA-32: deletes the task, after the confirmation', async ({ page }) => {
  const id = await askToDelete(page, 'Escrever o relatório');

  await expect(page).toHaveURL(`/tasks/${id}?delete=1`);
  await expect(confirm(page)).toBeVisible();
  await expect(
    deleteSection(page).getByRole('link', { name: 'Voltar' }),
  ).toHaveAttribute('href', `/tasks/${id}`);
  expect(await violationsOf(page)).toEqual([]);

  await confirm(page).click();

  await expect(visibleAlert(page, 'status')).toHaveText(
    'Tarefa Escrever o relatório excluída',
  );
  expect(new URL(page.url()).pathname).toBe('/tasks');
  expect(await hasTask(id)).toBe(false);
  await expect(
    main(page).getByRole('link', { name: 'Escrever o relatório' }),
  ).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-33: tells the task no longer exists', async ({ page }) => {
  const id = await askToDelete(page, 'A');
  // Deleted from another tab.
  await deleteTaskBehind(id);

  await confirm(page).click();

  await expect(visibleAlert(page, 'alert')).toHaveText(
    'A tarefa não existe mais.',
  );
  expect(new URL(page.url()).pathname).toBe('/tasks');
  expect(await violationsOf(page)).toEqual([]);
});

test('going back changes nothing', async ({ page }) => {
  const id = await askToDelete(page, 'Escrever o relatório');

  await deleteSection(page).getByRole('link', { name: 'Voltar' }).click();

  await expect(page).toHaveURL(`/tasks/${id}`);
  await expect(
    visibleText(page, 'Excluir a tarefa Escrever o relatório?'),
  ).toHaveCount(0);
  await expect(
    deleteSection(page).getByRole('link', { name: 'Excluir tarefa' }),
  ).toBeVisible();
  expect(await hasTask(id)).toBe(true);
});

test('asks for a verified email to delete', async ({ page }) => {
  const id = await askToDelete(page, 'Escrever o relatório');
  await unverifyEmail(ANA);

  await confirm(page).click();

  // Back to the page of the task, which asks for it too: every route of the
  // tasks does.
  await expect(page).toHaveURL(
    `/tasks/${id}?notice=action-refused&problem=email_unverified`,
  );
  const refused = visibleAlert(page, 'alert');
  await expect(refused).toContainText(
    'Confirme seu email para ver as tarefas.',
  );
  await expect(
    refused.getByRole('link', { name: 'Ir para a conta' }),
  ).toHaveAttribute('href', '/account');
  expect(await hasTask(id)).toBe(true);
});

test('shows the title of the notice as text', async ({ page }) => {
  await signIn(page);

  await page.goto('/tasks?notice=task-deleted&title=%3Cb%3Ex%3C%2Fb%3E');

  const notice = visibleAlert(page, 'status');
  await expect(notice).toHaveText('Tarefa <b>x</b> excluída');
  await expect(notice.locator('b')).toHaveCount(0);
});

test('the notice goes away on a tab', async ({ page }) => {
  // Another task: without any, the list has no tabs, only the first use.
  await createTask({ title: 'Revisar contrato' });
  const id = await askToDelete(page, 'Escrever o relatório');
  await confirm(page).click();
  await expect(visibleAlert(page, 'status')).toBeVisible();

  await main(page)
    .getByRole('tab', { name: /^Concluída/ })
    .click();

  await expect(page).toHaveURL('/tasks?status=done');
  await expect(visibleAlert(page, 'status')).toHaveCount(0);
  expect(await hasTask(id)).toBe(false);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-34: asks for JavaScript', async ({ page }) => {
    const { id } = await createTask({ title: 'Escrever o relatório' });
    // Not `signIn()`: without JavaScript, what is streamed stays hidden.
    await page.goto('/login');
    await fillLogin(page, ANA);
    await expect(page).toHaveURL('/account');

    for (const path of ['/tasks', `/tasks/${id}`]) {
      await page.goto(path);

      // No axe here: it runs as a script in the page.
      await expect(visibleText(page, ENABLE_JAVASCRIPT)).toBeVisible();
    }
  });
});
