import { expect, type Page, test } from '@playwright/test';
import { taskCursor } from '../fake-api';
import {
  createTask,
  endSessions,
  main,
  resetAuth,
  setApiState,
  signIn,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

// The rows of the tasks, without the one of the headers.
const rows = (page: Page) => main(page).locator('tbody tr');
const titles = (page: Page) => rows(page).getByRole('link');
const tabs = (page: Page) => main(page).getByRole('tab');
/** The tab of `label`, with its count or without it. */
const tab = (page: Page, label: string) =>
  main(page).getByRole('tab', { name: new RegExp(`^${label}( \\d+)?$`) });
const search = (page: Page) =>
  main(page).getByRole('searchbox', { name: 'Buscar tarefas' });
// Two digits, for the order of the titles to be the one of the creation.
const titleOf = (number: number) => `Tarefa ${String(number).padStart(2, '0')}`;
const nextPage = (page: Page) =>
  main(page).getByRole('link', { name: 'Próxima página' });

test.describe('the tabs, the search and the pages of the list of the tasks', () => {
  test('CA-09: the tabs show the count of each status', async ({ page }) => {
    await createTask({ title: 'Escrever o relatório', status: 'todo' });
    await createTask({ title: 'Pagar contas', status: 'todo' });
    await createTask({ title: 'Preparar a apresentação', status: 'doing' });
    await createTask({ title: 'Revisar relatório', status: 'done' });
    await signIn(page);
    await page.goto('/tasks');

    await expect(tabs(page)).toHaveText([
      'Todas 4',
      'A fazer 2',
      'Em andamento 1',
      'Concluída 1',
    ]);

    await tab(page, 'A fazer').click();

    await expect(page).toHaveURL('/tasks?status=todo');
    await expect(titles(page)).toHaveText([
      'Pagar contas',
      'Escrever o relatório',
    ]);
    await expect(tab(page, 'A fazer')).toHaveAttribute('aria-selected', 'true');
    await expect(tab(page, 'Todas')).toHaveAttribute('aria-selected', 'false');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-10: the search finds the tasks by a part of the title', async ({
    page,
  }) => {
    await createTask({ title: 'Escrever o relatório', status: 'todo' });
    await createTask({ title: 'Revisar relatório', status: 'done' });
    await createTask({ title: 'Pagar contas', status: 'todo' });
    await signIn(page);
    await page.goto('/tasks');
    await expect(rows(page)).toHaveCount(3);

    await search(page).fill('relat');
    await search(page).press('Enter');

    await expect(page).toHaveURL('/tasks?q=relat');
    await expect(titles(page)).toHaveText([
      'Revisar relatório',
      'Escrever o relatório',
    ]);
    await expect(tabs(page)).toHaveText([
      'Todas 2',
      'A fazer 1',
      'Em andamento 0',
      'Concluída 1',
    ]);
    await expect(search(page)).toHaveValue('relat');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-11: a search that finds nothing tells it, and clears', async ({
    page,
  }) => {
    await createTask({ title: 'Pagar contas', status: 'todo' });
    await signIn(page);
    await page.goto('/tasks');
    await expect(rows(page)).toHaveCount(1);

    await search(page).fill('relatório');
    await main(page).getByRole('button', { name: 'Buscar' }).click();

    await expect(main(page)).toContainText('Nenhuma tarefa encontrada');
    await expect(main(page)).toContainText(
      'Nenhuma tarefa tem “relatório” no título.',
    );
    await expect(main(page).getByRole('table')).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);

    await main(page).getByRole('link', { name: 'Limpar busca' }).click();

    await expect(page).toHaveURL('/tasks');
    await expect(titles(page)).toHaveText(['Pagar contas']);
    await expect(search(page)).toHaveValue('');
  });

  test('the search keeps the tab, and the tabs keep the search', async ({
    page,
  }) => {
    await createTask({ title: 'Escrever o relatório', status: 'todo' });
    await createTask({ title: 'Revisar relatório', status: 'done' });
    await signIn(page);
    await page.goto('/tasks?status=done');

    await search(page).fill('relat');
    await search(page).press('Enter');

    await expect(page).toHaveURL('/tasks?status=done&q=relat');
    await expect(titles(page)).toHaveText(['Revisar relatório']);

    await tab(page, 'A fazer').click();

    await expect(page).toHaveURL('/tasks?status=todo&q=relat');
    await expect(titles(page)).toHaveText(['Escrever o relatório']);
  });

  test('tells when no task has the status of the tab', async ({ page }) => {
    await createTask({ title: 'A', status: 'todo' });
    await signIn(page);

    await page.goto('/tasks?status=done');

    await expect(main(page)).toContainText('Nenhuma tarefa encontrada');
    await expect(
      main(page).getByRole('link', { name: 'Limpar busca' }),
    ).toHaveCount(0);
    await expect(main(page).getByRole('table')).toHaveCount(0);
    await expect(tab(page, 'Concluída')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(await violationsOf(page)).toEqual([]);
  });

  test('shows every task with a status that does not exist', async ({
    page,
  }) => {
    await createTask({ title: 'A', status: 'todo' });
    await createTask({ title: 'B', status: 'done' });
    await signIn(page);

    await page.goto('/tasks?status=xyz');

    await expect(titles(page)).toHaveText(['B', 'A']);
    await expect(tab(page, 'Todas')).toHaveAttribute('aria-selected', 'true');
  });

  test('the next page keeps the tab, the search and the order', async ({
    page,
  }) => {
    const ids: string[] = [];
    for (let number = 1; number <= 21; number++) {
      const { id } = await createTask({
        title: titleOf(number),
        status: 'todo',
      });
      ids.push(id);
      // Among the first 20 of the organization, and not of the tab.
      if (number === 1) await createTask({ title: 'Pronta', status: 'done' });
    }
    const cursor = taskCursor('oldest', { id: ids[19], dueAt: null });
    await signIn(page);

    await page.goto('/tasks?status=todo&q=tarefa&sort=oldest');

    await expect(rows(page)).toHaveCount(20);
    await expect(titles(page)).toHaveText(
      Array.from({ length: 20 }, (_, index) => titleOf(index + 1)),
    );
    await expect(nextPage(page)).toHaveAttribute(
      'href',
      `/tasks?status=todo&q=tarefa&sort=oldest&cursor=${cursor}`,
    );

    await nextPage(page).click();

    await expect(page).toHaveURL(
      `/tasks?status=todo&q=tarefa&sort=oldest&cursor=${cursor}`,
    );
    await expect(titles(page)).toHaveText(['Tarefa 21']);
    await expect(nextPage(page)).toHaveCount(0);
    await expect(tab(page, 'A fazer')).toHaveAttribute('aria-selected', 'true');
  });

  test('tells when the API does not answer', async ({ page }) => {
    await signIn(page);
    await setApiState('offline');

    await page.goto('/tasks');

    await expect(main(page)).toContainText(
      'Não foi possível carregar as tarefas. Tente de novo em instantes.',
    );
    await expect(main(page).getByRole('table')).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('with a session the API refused, the login comes back to the tab, the search and the order, on the first page', async ({
    page,
  }) => {
    const { id } = await createTask({ title: 'A', status: 'doing' });
    await signIn(page);
    await endSessions();

    // The cursor is of the organization active now: the login may change it.
    await page.goto(
      `/tasks?status=doing&q=a&sort=oldest&cursor=${taskCursor('oldest', { id, dueAt: null })}`,
    );

    await expect(page).toHaveURL(
      `/login?next=${encodeURIComponent('/tasks?status=doing&q=a&sort=oldest')}`,
    );
  });
});
