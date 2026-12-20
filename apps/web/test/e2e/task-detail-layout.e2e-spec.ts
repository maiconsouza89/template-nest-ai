import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  createTask,
  expectBelow,
  main,
  nameAccount,
  resetAuth,
  setApiState,
  signIn,
  storeTheme,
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

test('the outline buttons keep their border in the light theme: Editar, and Cancelar of the form', async ({
  page,
}) => {
  await storeTheme(page, 'light');
  await page.setViewportSize(DESKTOP);
  const { id } = await createTask({ title: CONTRACT, createdAt: CREATED_AT });
  await signIn(page);
  /** The color of the border of `locator`: none would be transparent. */
  const borderOf = (locator: Locator) =>
    locator.evaluate((element) => getComputedStyle(element).borderTopColor);

  await page.goto(`/tasks/${id}`);
  const edit = main(page).getByRole('link', { name: 'Editar' });
  await expect(edit).toBeVisible();
  expect(await borderOf(edit)).not.toBe('rgba(0, 0, 0, 0)');

  await edit.click();
  const cancel = main(page).getByRole('link', { name: 'Cancelar' });
  await expect(cancel).toBeVisible();
  expect(await borderOf(cancel)).not.toBe('rgba(0, 0, 0, 0)');
});

test.describe('the way back to the section', () => {
  const PHONE = { width: 390, height: 844 };
  const ORGANIZATION = `/organizations/${FAKE_ORGANIZATION.id}`;
  /** The link back to a section, whichever: none on some pages. */
  const anyBack = (page: Page) =>
    main(page).getByRole('link', { name: /^Voltar à/ });
  const backTo = (page: Page, name: string) =>
    main(page).getByRole('link', { name, exact: true });

  /** Opens `path` in a window of `size`, as it loads there. */
  async function openAt(page: Page, path: string, size = PHONE) {
    await page.setViewportSize(size);
    await page.goto(path);
    await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible();
  }

  /** The link back is in sight, 44px tall, with the arrow before the text. */
  async function expectBack(page: Page, name: string, href: string) {
    const back = backTo(page, name);
    await expect(back).toBeVisible();
    await expect(back).toHaveAttribute('href', href);
    expect((await boxOf(back)).height).toBeGreaterThanOrEqual(44);
    expect(
      await back.evaluate((link) => {
        const first = link.firstElementChild;
        return (
          first?.tagName === 'svg' &&
          first.classList.contains('lucide-chevron-left') &&
          link.textContent === link.textContent?.trimStart()
        );
      }),
    ).toBe(true);
  }

  test.beforeEach(async ({ page }) => {
    // Signed in on the computer: on a phone, the sidebar it checks is
    // closed. Each page then loads in its window.
    await page.setViewportSize(DESKTOP);
    await signIn(page);
  });

  test('CA-75 on the phone, "Voltar às tarefas" at the top of the page of a task', async ({
    page,
  }) => {
    const { id } = await createTask({ title: CONTRACT, createdAt: CREATED_AT });

    await openAt(page, `/tasks/${id}`);

    await expectBack(page, 'Voltar às tarefas', '/tasks');
    // At the top of the content: above the actions, 44px tall, and the
    // title.
    const edit = main(page).getByRole('link', { name: 'Editar' });
    const remove = main(page).getByRole('button', { name: 'Excluir' });
    await expectBelow(backTo(page, 'Voltar às tarefas'), edit);
    await expectBelow(edit, heading(page));
    expect((await boxOf(edit)).height).toBeGreaterThanOrEqual(44);
    expect((await boxOf(remove)).height).toBeGreaterThanOrEqual(44);
    expect(await violationsOf(page)).toEqual([]);

    // Also in its form.
    await openAt(page, `/tasks/${id}?edit=1`);
    await expectBack(page, 'Voltar às tarefas', '/tasks');

    await backTo(page, 'Voltar às tarefas').click();

    await expect(page).toHaveURL('/tasks');
    await expect(
      main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' }),
    ).toBeVisible();
  });

  test('CA-75 on the phone, the pages below a section go back to it', async ({
    page,
  }) => {
    await openAt(page, '/tasks/new');
    await expectBack(page, 'Voltar às tarefas', '/tasks');

    await openAt(page, '/organizations/new');
    await expectBack(page, 'Voltar às organizações', '/organizations');
    expect(await violationsOf(page)).toEqual([]);

    await openAt(page, `${ORGANIZATION}/members`);
    await expectBack(page, 'Voltar às organizações', '/organizations');
    // Before the action of the tab.
    await expectBelow(
      backTo(page, 'Voltar às organizações'),
      main(page).getByRole('button', { name: 'Convidar' }),
    );

    await backTo(page, 'Voltar às organizações').click();

    await expect(page).toHaveURL('/organizations');
  });

  test('CA-75 on the phone, no link back on a section, the home or the account', async ({
    page,
  }) => {
    await createTask({ title: CONTRACT });
    for (const path of ['/tasks', '/organizations', '/', '/account']) {
      await openAt(page, path);

      await expect(anyBack(page), path).toHaveCount(0);
    }
  });

  test('CA-75 on the computer, no link back: the breadcrumb is the way back', async ({
    page,
  }) => {
    const { id } = await createTask({ title: CONTRACT });
    for (const path of [
      `/tasks/${id}`,
      '/tasks/new',
      '/organizations/new',
      `${ORGANIZATION}/members`,
    ]) {
      await openAt(page, path, DESKTOP);

      await expect(anyBack(page), path).toHaveCount(0);
      await expect(
        main(page)
          .getByRole('navigation', { name: 'Trilha de navegação' })
          .getByRole('link')
          .first(),
        path,
      ).toHaveAttribute('href', /^\/(tasks|organizations)$/);
    }
  });
});
