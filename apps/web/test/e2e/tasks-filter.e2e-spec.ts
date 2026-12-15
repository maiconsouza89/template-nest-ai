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

const items = (page: Page) => main(page).getByRole('listitem');
const filter = (page: Page, name: string) =>
  main(page)
    .getByRole('navigation', { name: 'Filtrar por status' })
    .getByRole('link', { name, exact: true });
// Two digits, for the order of the titles to be the one of the creation.
const titleOf = (number: number) => `Tarefa ${String(number).padStart(2, '0')}`;
const nextPage = (page: Page) =>
  main(page).getByRole('link', { name: 'Próxima página' });

test.describe('the filter and the pages of the list of the tasks', () => {
  test('CA-16: filters the tasks by status', async ({ page }) => {
    await createTask({ title: 'A', status: 'todo' });
    await createTask({ title: 'B', status: 'doing' });
    await signIn(page);
    await page.goto('/tasks');
    await expect(items(page)).toHaveCount(2);

    await filter(page, 'Em andamento').click();

    await expect(page).toHaveURL('/tasks?status=doing');
    await expect(items(page)).toHaveCount(1);
    await expect(items(page).nth(0)).toContainText('B');
    await expect(filter(page, 'Em andamento')).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(filter(page, 'Todas')).not.toHaveAttribute('aria-current');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-17: tells when no task has the status of the filter', async ({
    page,
  }) => {
    await createTask({ title: 'A', status: 'todo' });
    await signIn(page);

    await page.goto('/tasks?status=done');

    await expect(main(page)).toContainText(
      'Nenhuma tarefa com o status Concluída.',
    );
    await expect(items(page)).toHaveCount(0);
    await expect(filter(page, 'Concluída')).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-18: shows every task with a status that does not exist', async ({
    page,
  }) => {
    await createTask({ title: 'A', status: 'todo' });
    await createTask({ title: 'B', status: 'done' });
    await signIn(page);

    await page.goto('/tasks?status=xyz');

    await expect(items(page)).toHaveCount(2);
    await expect(items(page).nth(0)).toContainText('A');
    await expect(items(page).nth(1)).toContainText('B');
    await expect(filter(page, 'Todas')).toHaveAttribute('aria-current', 'page');
  });

  test('CA-19: the next page keeps the filter', async ({ page }) => {
    const ids: string[] = [];
    for (let number = 1; number <= 21; number++) {
      const { id } = await createTask({
        title: titleOf(number),
        status: 'todo',
      });
      ids.push(id);
      // Among the first 20 of the organization, and not of the filter.
      if (number === 1) await createTask({ title: 'Pronta', status: 'done' });
    }
    const cursor = taskCursor('oldest', { id: ids[19], dueAt: null });
    await signIn(page);

    await page.goto('/tasks?status=todo');

    await expect(items(page)).toHaveCount(20);
    await expect(items(page).getByRole('link')).toHaveText(
      Array.from({ length: 20 }, (_, index) => titleOf(index + 1)),
    );
    await expect(nextPage(page)).toHaveAttribute(
      'href',
      `/tasks?status=todo&cursor=${cursor}`,
    );

    await nextPage(page).click();

    await expect(page).toHaveURL(`/tasks?status=todo&cursor=${cursor}`);
    await expect(items(page)).toHaveCount(1);
    await expect(items(page).nth(0)).toContainText('Tarefa 21');
    await expect(nextPage(page)).toHaveCount(0);
    await expect(filter(page, 'A fazer')).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('CA-21: tells when the API does not answer', async ({ page }) => {
    await signIn(page);
    await setApiState('offline');

    await page.goto('/tasks');

    await expect(main(page)).toContainText(
      'Não foi possível carregar as tarefas. Tente de novo em instantes.',
    );
    await expect(items(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('with a session the API refused, the login comes back to the filter, on its first page', async ({
    page,
  }) => {
    const { id } = await createTask({ title: 'A', status: 'doing' });
    await signIn(page);
    await endSessions();

    // The cursor is of the organization active now: the login may change it.
    await page.goto(
      `/tasks?status=doing&cursor=${taskCursor('oldest', { id, dueAt: null })}`,
    );

    await expect(page).toHaveURL('/login?next=%2Ftasks%3Fstatus%3Ddoing');
  });
});
