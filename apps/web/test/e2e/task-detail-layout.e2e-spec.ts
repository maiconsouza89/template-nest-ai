import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  ANA,
  createTask,
  expectBelow,
  main,
  nameAccount,
  resetAuth,
  setApiState,
  signIn,
  taskDescription,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const DESKTOP = { width: 1440, height: 900 };
const NARROW = { width: 800, height: 900 };

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
  await nameAccount(ANA, 'Ana Souza');
});

test.afterAll(() => setApiState('ok'));

const CONTRACT = 'Revisar contrato do fornecedor de logística';
const CLAUSES =
  'Conferir as cláusulas de prazo, multa por atraso e reajuste antes da renovação.';
// Created at 09:00 of 2/12/2026 in Brasília: not a due date, it does not
// pass with the clock.
const CREATED_AT = '2026-12-02T12:00:00.000Z';

const heading = (page: Page) => main(page).getByRole('heading', { level: 1 });
const createdBy = (page: Page) => main(page).getByText(/^Criada por /);
const properties = (page: Page) =>
  main(page).locator('[data-slot="task-properties"]');

/** The box of `locator` in the page. */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box as NonNullable<typeof box>;
}

/** The color of the text of `locator`, as the browser computes it. */
const colorOf = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).color);

/** Creates the task, signs ana in and opens its page, up to its title. */
async function openTask(page: Page, task: { description?: string }) {
  const { id } = await createTask({
    title: CONTRACT,
    createdAt: CREATED_AT,
    ...task,
  });
  await signIn(page);
  await page.goto(`/tasks/${id}`);
  await expect(heading(page)).toHaveText(CONTRACT);
}

test.describe('the page of a task', () => {
  test('CA-15 shows the task in two columns', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await openTask(page, { description: CLAUSES });

    // On the left: the title, who created it and when, and the description.
    await expect(createdBy(page)).toHaveText(
      'Criada por Ana Souza em 02/12/2026',
    );
    await expect(taskDescription(page)).toHaveText(CLAUSES);
    await expectBelow(heading(page), createdBy(page));
    await expectBelow(createdBy(page), taskDescription(page));
    const title = await boxOf(heading(page));
    const text = await boxOf(taskDescription(page));
    expect(text.x).toBe(title.x);

    // On the right, from the top of the title: the properties, to read.
    const panel = await boxOf(properties(page));
    expect(panel.x).toBeGreaterThanOrEqual(text.x + text.width);
    expect(panel.y).toBe(title.y);
    await expect(properties(page).locator('dt')).toHaveText([
      'Status',
      'Responsável',
      'Prazo',
      'Autor',
      'Criada em',
    ]);
    await expect(
      properties(page).locator('input, textarea, select, button'),
    ).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-16 tells the task has no description', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await openTask(page, {});

    await expect(taskDescription(page)).toHaveText('Sem descrição');
    // In gray, as the line of who created it.
    expect(await colorOf(taskDescription(page))).toBe(
      await colorOf(createdBy(page)),
    );
  });

  test('CA-17 puts the properties under the description in a narrow window', async ({
    page,
  }) => {
    await page.setViewportSize(NARROW);
    await openTask(page, { description: CLAUSES });

    await expectBelow(taskDescription(page), properties(page));
    const text = await boxOf(taskDescription(page));
    const panel = await boxOf(properties(page));
    expect(panel.x).toBe(text.x);
    expect(await violationsOf(page)).toEqual([]);
  });
});

test.describe('the way back to the list', () => {
  const PHONE = { width: 390, height: 844 };
  const back = (page: Page) =>
    main(page).getByRole('link', { name: 'Voltar às tarefas' });

  test('CA-75 on the phone, "Voltar às tarefas" at the top of the content', async ({
    page,
  }) => {
    // Signed in on the computer: on a phone, the sidebar it checks is
    // closed.
    await page.setViewportSize(DESKTOP);
    await openTask(page, {});
    await page.setViewportSize(PHONE);

    await expect(back(page)).toBeVisible();
    await expect(back(page)).toHaveAttribute('href', '/tasks');
    expect((await boxOf(back(page))).height).toBeGreaterThanOrEqual(44);
    // At the top of the content: above the actions and the title.
    const edit = main(page).getByRole('link', { name: 'Editar' });
    await expectBelow(back(page), edit);
    await expectBelow(edit, heading(page));
    expect(await violationsOf(page)).toEqual([]);

    await back(page).click();

    await expect(page).toHaveURL('/tasks');
    await expect(
      main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' }),
    ).toBeVisible();
  });

  test('CA-75 not on the computer, where the breadcrumb is the way back', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await openTask(page, {});

    await expect(back(page)).toHaveCount(0);
    await expect(
      main(page)
        .getByRole('navigation', { name: 'Trilha de navegação' })
        .getByRole('link', { name: 'Tarefas', exact: true }),
    ).toHaveAttribute('href', '/tasks');
  });
});
