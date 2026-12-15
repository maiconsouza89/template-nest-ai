import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  ANA,
  createTask,
  deleteTaskBehind,
  fillLogin,
  main,
  openDeleteDialog,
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

const confirm = (dialog: Locator) =>
  dialog.getByRole('button', { name: 'Excluir', exact: true });

/** The alert of the page in sight, of the success or of the error. */
const visibleAlert = (page: Page, role: 'status' | 'alert') =>
  main(page).getByRole(role).filter({ visible: true });

const hasTask = async (id: string) =>
  (await readTasks()).some((task) => task.id === id);

/**
 * Creates the task of `title`, signs ana in, opens the page of it and the
 * dialog that confirms deleting it. Its id and the dialog.
 */
async function askToDelete(page: Page, title: string) {
  const { id } = await createTask({ title });
  await signIn(page);
  await page.goto(`/tasks/${id}`);
  const dialog = await openDeleteDialog(page, title);
  return { id, dialog };
}

test('CA-25: deletes the task, from the dialog', async ({ page }) => {
  // Every URL of the page, from the start.
  const urls: string[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) urls.push(frame.url());
  });
  const { id, dialog } = await askToDelete(page, 'Escrever o relatório');

  await expect(dialog).toContainText('Não dá para desfazer.');
  await expect(
    dialog.getByRole('button', { name: 'Cancelar', exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(`/tasks/${id}`);
  expect(await violationsOf(page)).toEqual([]);

  await confirm(dialog).click();

  await expect(visibleAlert(page, 'status')).toHaveText(
    'Tarefa Escrever o relatório excluída',
  );
  expect(new URL(page.url()).pathname).toBe('/tasks');
  expect(await hasTask(id)).toBe(false);
  await expect(
    main(page).getByRole('link', { name: 'Escrever o relatório' }),
  ).toHaveCount(0);
  urls.push(page.url());
  expect(urls.filter((url) => url.includes('delete=1'))).toEqual([]);
  // The pointer, still where "Excluir" was, hovers "Nova tarefa": axe would
  // read its colors of the hover.
  await page.mouse.move(0, 0);
  expect(await violationsOf(page)).toEqual([]);
});

test('tells the task no longer exists', async ({ page }) => {
  const { id, dialog } = await askToDelete(page, 'A');
  // Deleted from another tab.
  await deleteTaskBehind(id);

  await confirm(dialog).click();

  await expect(visibleAlert(page, 'alert')).toHaveText(
    'A tarefa não existe mais.',
  );
  expect(new URL(page.url()).pathname).toBe('/tasks');
  // Away from "Nova tarefa", under the pointer: as in CA-25.
  await page.mouse.move(0, 0);
  expect(await violationsOf(page)).toEqual([]);
});

test('cancelling in the dialog changes nothing', async ({ page }) => {
  const { id, dialog } = await askToDelete(page, 'Escrever o relatório');

  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();

  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(`/tasks/${id}`);
  // The focus goes back to the button that opened the dialog.
  await expect(
    main(page).getByRole('button', { name: 'Excluir', exact: true }),
  ).toBeFocused();
  expect(await hasTask(id)).toBe(true);
});

test('?delete=1 opens the task to read, with no dialog', async ({ page }) => {
  const { id } = await createTask({ title: 'Escrever o relatório' });
  await signIn(page);

  await page.goto(`/tasks/${id}?delete=1`);

  await expect(page).toHaveURL(`/tasks/${id}?delete=1`);
  await expect(
    main(page).getByRole('button', { name: 'Excluir', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  expect(await hasTask(id)).toBe(true);
});

test('asks for a verified email to delete', async ({ page }) => {
  const { id, dialog } = await askToDelete(page, 'Escrever o relatório');
  await unverifyEmail(ANA);

  await confirm(dialog).click();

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
  const { id, dialog } = await askToDelete(page, 'Escrever o relatório');
  await confirm(dialog).click();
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

  test('asks for JavaScript', async ({ page }) => {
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
