import { expect, type Page, test } from '@playwright/test';
import { taskCursor } from '../fake-api';
import {
  createTask,
  endSessions,
  main,
  openTasks,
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
// The chips of the status: links, the current one with `aria-current`.
const chips = (page: Page) =>
  main(page).getByRole('navigation', { name: 'Status das tarefas' });
const tabs = (page: Page) => chips(page).getByRole('link');
/** The chip of `label`, with its count or without it. */
const tab = (page: Page, label: string) =>
  chips(page).getByRole('link', { name: new RegExp(`^${label}( \\d+)?$`) });
const search = (page: Page) =>
  main(page).getByRole('searchbox', { name: 'Buscar tarefas' });
// Two digits, for the order of the titles to be the one of the creation.
const titleOf = (number: number) => `Tarefa ${String(number).padStart(2, '0')}`;
const loadMore = (page: Page) =>
  main(page).getByRole('button', { name: 'Carregar mais' });
const sortButton = (page: Page) =>
  main(page).getByRole('button', { name: /^Ordenação: / });

/**
 * Opens the menu of the order. Before React takes the page over, a click
 * does nothing: clicks again.
 */
async function openSortMenu(page: Page) {
  await expect(async () => {
    await sortButton(page).click();
    await expect(page.getByRole('menu')).toBeVisible({ timeout: 1_000 });
  }).toPass();
}

/** Creates the tasks of `Tarefa 01` to `Tarefa <count>`, A fazer; their ids. */
async function createNumberedTasks(count: number): Promise<string[]> {
  const ids: string[] = [];
  for (let number = 1; number <= count; number++) {
    ids.push((await createTask({ title: titleOf(number) })).id);
  }
  return ids;
}

test.describe('the tabs, the search, the order and the pages of the list of the tasks', () => {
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
    await expect(tab(page, 'A fazer')).toHaveAttribute('aria-current', 'page');
    await expect(tab(page, 'Todas')).not.toHaveAttribute('aria-current');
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
      'aria-current',
      'page',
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
    await expect(tab(page, 'Todas')).toHaveAttribute('aria-current', 'page');
  });

  test('CA-13: the order by the nearest due date', async ({ page }) => {
    // 05/01 and 10/01 of 2027, at 23:59 in Brasília. In an order of
    // creation that the newest first does not share with the due date.
    await createTask({
      title: 'Prazo em 05/01',
      dueAt: '2027-01-06T02:59:00.000Z',
    });
    await createTask({ title: 'Sem prazo' });
    await createTask({
      title: 'Prazo em 10/01',
      dueAt: '2027-01-11T02:59:00.000Z',
    });
    await signIn(page);
    await page.goto('/tasks');
    await expect(sortButton(page)).toHaveAccessibleName(
      'Ordenação: Mais recentes',
    );
    await expect(titles(page)).toHaveText([
      'Prazo em 10/01',
      'Sem prazo',
      'Prazo em 05/01',
    ]);

    await openSortMenu(page);
    expect(await violationsOf(page)).toEqual([]);
    await page
      .getByRole('menuitemradio', { name: 'Prazo mais próximo' })
      .click();

    await expect(page).toHaveURL('/tasks?sort=due');
    await expect(titles(page)).toHaveText([
      'Prazo em 05/01',
      'Prazo em 10/01',
      'Sem prazo',
    ]);
    await expect(sortButton(page)).toHaveAccessibleName(
      'Ordenação: Prazo mais próximo',
    );
  });

  test('the open menu of the order moves nothing, and the chips have no scrollbar', async ({
    page,
  }) => {
    await createTask({ title: 'Escrever o relatório' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);
    // The list, and not its Skeleton: its chips, without the counts, are
    // narrower, and the search and the order move when the list comes.
    await openTasks(page);
    // The line of the chips scrolls only sideways, and only when they do
    // not fit: here they do.
    const box = main(page).locator('[data-slot="status-chips-list"]');
    await expect(box).toBeVisible();
    expect(
      await box.evaluate((element) => {
        const { overflowX, overflowY } = getComputedStyle(element);
        const scrolls = (overflow: string) =>
          overflow === 'auto' || overflow === 'scroll';
        return {
          down:
            scrolls(overflowY) && element.scrollHeight > element.clientHeight,
          sideways:
            scrolls(overflowX) && element.scrollWidth > element.clientWidth,
        };
      }),
    ).toEqual({ down: false, sideways: false });

    const submit = main(page).getByRole('button', { name: 'Buscar' });
    const places = async () => [
      await search(page).boundingBox(),
      await submit.boundingBox(),
      await sortButton(page).boundingBox(),
    ];
    const before = await places();
    await openSortMenu(page);
    expect(await places()).toEqual(before);
  });

  test('CA-14: "Carregar mais" adds the next tasks below, without the cursor in the URL', async ({
    page,
  }) => {
    await createNumberedTasks(25);
    await signIn(page);
    await page.goto('/tasks');
    await expect(rows(page)).toHaveCount(20);

    await loadMore(page).click();

    await expect(rows(page)).toHaveCount(25);
    const shown = await titles(page).allTextContents();
    expect(new Set(shown).size).toBe(25);
    expect(shown.toSorted()).toEqual(
      Array.from({ length: 25 }, (_, index) => titleOf(index + 1)),
    );
    await expect(loadMore(page)).toHaveCount(0);
    await expect(page).toHaveURL('/tasks');
    expect(page.url()).not.toContain('cursor');
  });

  test('"Carregar mais" keeps the tab, the search and the order', async ({
    page,
  }) => {
    for (let number = 1; number <= 21; number++) {
      await createTask({ title: titleOf(number), status: 'todo' });
      // Among the first 20 of the organization, and not of the tab.
      if (number === 1) await createTask({ title: 'Pronta', status: 'done' });
    }
    await signIn(page);

    await page.goto('/tasks?status=todo&q=tarefa&sort=oldest');

    await expect(rows(page)).toHaveCount(20);
    await expect(titles(page)).toHaveText(
      Array.from({ length: 20 }, (_, index) => titleOf(index + 1)),
    );

    await loadMore(page).click();

    await expect(titles(page)).toHaveText(
      Array.from({ length: 21 }, (_, index) => titleOf(index + 1)),
    );
    await expect(loadMore(page)).toHaveCount(0);
    await expect(page).toHaveURL('/tasks?status=todo&q=tarefa&sort=oldest');
    await expect(tab(page, 'A fazer')).toHaveAttribute('aria-current', 'page');
  });

  test('a cursor in the URL, of an old link, opens the first 20 tasks', async ({
    page,
  }) => {
    const ids = await createNumberedTasks(21);
    await signIn(page);

    await page.goto(
      `/tasks?cursor=${taskCursor('newest', { id: ids[1], dueAt: null })}`,
    );

    await expect(titles(page)).toHaveText(
      Array.from({ length: 20 }, (_, index) => titleOf(21 - index)),
    );
    await expect(loadMore(page)).toBeVisible();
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

  test('with a session the API refused, the login comes back to the tab, the search and the order', async ({
    page,
  }) => {
    const { id } = await createTask({ title: 'A', status: 'doing' });
    await signIn(page);
    await endSessions();

    // An old link, with a cursor: the list leaves it out.
    await page.goto(
      `/tasks?status=doing&q=a&sort=oldest&cursor=${taskCursor('oldest', { id, dueAt: null })}`,
    );

    await expect(page).toHaveURL(
      `/login?next=${encodeURIComponent('/tasks?status=doing&q=a&sort=oldest')}`,
    );
  });
});
