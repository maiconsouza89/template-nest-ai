import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  boxOf,
  createOrganization,
  createTask,
  inDays,
  main,
  nameAccount,
  openTasks,
  resetAuth,
  setApiState,
  signIn,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const MEETING = 'Agendar reunião';
const REPORT = 'Preparar relatório mensal de vendas com gráficos';

const chips = (page: Page) =>
  main(page).getByRole('navigation', { name: 'Status das tarefas' });
const chipLinks = (page: Page) => chips(page).getByRole('link');
/** The chip of `label`, with its count or without it. */
const chip = (page: Page, label: string) =>
  chips(page).getByRole('link', { name: new RegExp(`^${label}( \\d+)?$`) });
const table = (page: Page) => main(page).getByRole('table');
/** The row of the task of `title`, in the table. */
const rowOf = (page: Page, title: string) =>
  table(page)
    .locator('tbody tr')
    .filter({ has: page.getByRole('link', { name: title }) });
/** The item of the task of `title`, in the list of the phone. */
const itemOf = (page: Page, title: string) =>
  main(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('link', { name: title }) });
const newTask = (page: Page) =>
  main(page).getByRole('link', { name: 'Nova tarefa' });
// The popup of Base UI has no role: found by its slot, as in the shell.
const tooltip = (page: Page) =>
  main(page).locator('[data-slot="tooltip-content"]');

/** Clicks the middle of `locator` as a pointer would, whatever covers it. */
async function clickAt(page: Page, locator: Locator) {
  const box = await boxOf(locator);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

test.describe('the list on the computer', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP);
  });

  test('CA-07 the list is wide, and a long title is whole', async ({
    page,
  }) => {
    await createTask({ title: REPORT, dueAt: inDays(30) });
    await signIn(page);

    await openTasks(page);

    const box = await boxOf(main(page).locator('[data-slot="task-table"]'));
    expect(box.width).toBeGreaterThan(1000);
    const title = rowOf(page, REPORT).getByRole('link', { name: REPORT });
    expect(
      await title.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true);
  });

  test('CA-10 the chips of the status, with the count of each', async ({
    page,
  }) => {
    for (const [status, count] of [
      ['todo', 5],
      ['doing', 4],
      ['done', 3],
    ] as const) {
      for (let number = 1; number <= count; number++) {
        await createTask({ title: `${status} ${number}`, status });
      }
    }
    await signIn(page);

    await openTasks(page);

    await expect(chipLinks(page)).toHaveText([
      'Todas 12',
      'A fazer 5',
      'Em andamento 4',
      'Concluída 3',
    ]);
    await expect(
      chips(page).locator('[data-slot="status-chip-count"]'),
    ).toHaveText(['12', '5', '4', '3']);
    await expect(chip(page, 'Todas')).toHaveAttribute('aria-current', 'page');
    // The current chip is filled with the color of the text of the page;
    // the others have only the border.
    const text = await page.evaluate(
      () => getComputedStyle(document.body).color,
    );
    const look = (locator: Locator) =>
      locator.evaluate((element) => {
        const style = getComputedStyle(element);
        return {
          background: style.backgroundColor,
          border: style.borderTopWidth,
        };
      });
    expect((await look(chip(page, 'Todas'))).background).toBe(text);
    for (const label of ['A fazer', 'Em andamento', 'Concluída']) {
      await expect(chip(page, label)).not.toHaveAttribute('aria-current');
      expect(await look(chip(page, label))).toEqual({
        background: 'rgba(0, 0, 0, 0)',
        border: '1px',
      });
    }

    await chip(page, 'A fazer').click();

    await expect(page).toHaveURL('/tasks?status=todo');
    await expect(chip(page, 'A fazer')).toHaveAttribute('aria-current', 'page');
    await expect(chip(page, 'Todas')).not.toHaveAttribute('aria-current');
    await expect(table(page).locator('tbody tr')).toHaveCount(5);
  });

  test('CA-11 the whole row of a task opens it', async ({ page }) => {
    await nameAccount(BIA, 'Bruno Lima');
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const { id } = await createTask({
      title: MEETING,
      dueAt: inDays(30),
      assignee: BIA,
      author: BIA,
    });
    await createTask({ title: REPORT });
    await signIn(page);
    await openTasks(page);

    const row = rowOf(page, MEETING);
    // Still one link in the row: the title.
    await expect(row.getByRole('link')).toHaveCount(1);
    await expect(row.getByRole('link')).toHaveAttribute('href', `/tasks/${id}`);
    const assignee = row.getByRole('cell').nth(2);
    const author = row.getByRole('cell').nth(4);

    // The cell of the due date, then what sits above the link of the row
    // for its tooltip: the name and the avatar of the assignee, and the
    // avatar of the author.
    for (const spot of [
      row.getByRole('cell').nth(3),
      assignee.getByText('Bruno Lima'),
      assignee.locator('[data-slot=avatar]'),
      author.locator('[data-slot=avatar]'),
    ]) {
      await clickAt(page, spot);

      await expect(page).toHaveURL(`/tasks/${id}`);
      await expect(
        main(page).getByRole('heading', { level: 1, name: MEETING }),
      ).toBeVisible();
      await openTasks(page);
    }

    // The tooltips still open, by the pointer and by the focus; a click in
    // one, or one that selects the name, keeps the list.
    await author.locator('[data-slot=avatar]').hover();
    await expect(tooltip(page)).toHaveText(`Bruno Lima${BIA}`);
    await tooltip(page).click();
    await expect(page).toHaveURL('/tasks');
    const name = await boxOf(assignee.getByText('Bruno Lima'));
    await page.mouse.move(name.x + 1, name.y + name.height / 2);
    await page.mouse.down();
    await page.mouse.move(name.x + name.width - 1, name.y + name.height / 2, {
      steps: 5,
    });
    await page.mouse.up();
    expect(await page.evaluate(() => getSelection()?.toString())).not.toBe('');
    await expect(page).toHaveURL('/tasks');
    await page.mouse.move(0, 0);
    await expect(tooltip(page)).toHaveCount(0);
    // By the Tab, from the title: the name of the assignee is next.
    await row.getByRole('link').focus();
    await page.keyboard.press('Tab');
    await expect(tooltip(page)).toHaveText(`Bruno Lima${BIA}`);
  });

  test('CA-12 the author only by the avatar', async ({ page }) => {
    await nameAccount(BIA, 'Bruno Lima');
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await createTask({ title: MEETING, author: BIA });
    await signIn(page);

    await openTasks(page);

    const author = rowOf(page, MEETING).getByRole('cell').nth(4);
    await expect(author.locator('[data-slot=avatar]')).toHaveText('BL');
    // Nothing in sight but the avatar.
    await expect(author).toHaveText('BL');
    await expect(
      rowOf(page, MEETING).getByRole('cell', { name: 'Autor: Bruno Lima' }),
    ).toHaveCount(1);
    expect(await violationsOf(page)).toEqual([]);

    await author.locator('[data-slot=avatar]').hover();

    await expect(tooltip(page)).toHaveText(`Bruno Lima${BIA}`);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-13 the author of an account that was deleted', async ({ page }) => {
    await createTask({ title: MEETING, author: null });
    await signIn(page);

    await openTasks(page);

    const author = rowOf(page, MEETING).getByRole('cell', {
      name: 'Autor: Conta excluída',
    });
    await expect(author).toHaveCount(1);
    const deleted = author.locator('[data-slot="deleted-avatar"]');
    await expect(deleted).toBeVisible();
    expect(
      await deleted.evaluate(
        (element) => getComputedStyle(element).borderStyle,
      ),
    ).toBe('dashed');
    await expect(author).toHaveText('');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('the assignee by the name only, the email in the tooltip', async ({
    page,
  }) => {
    await nameAccount(BIA, 'Bruno Lima');
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await createTask({ title: MEETING, assignee: BIA });
    await signIn(page);

    await openTasks(page);

    const assignee = rowOf(page, MEETING).getByRole('cell').nth(2);
    await expect(assignee).toHaveText('BLBruno Lima');

    await assignee.getByText('Bruno Lima').hover();

    await expect(tooltip(page)).toHaveText(`Bruno Lima${BIA}`);
  });
});

test.describe('the list on the phone', () => {
  test.beforeEach(async ({ page }) => {
    await nameAccount(BIA, 'Bruno Lima');
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await createTask({ title: REPORT, status: 'doing' });
    await createTask({ title: MEETING, assignee: BIA, dueAt: inDays(30) });
    await signIn(page);
    // After the login: on a phone, the sidebar it checks is closed.
    await page.setViewportSize(PHONE);
    await openTasks(page);
  });

  test('CA-24 the whole item of a task opens it', async ({ page }) => {
    const item = itemOf(page, MEETING);
    const link = item.getByRole('link', { name: MEETING });
    const avatar = item.locator('[data-slot=avatar]');
    await expect(item.getByRole('link')).toHaveCount(1);
    // The assignee by the avatar, and by the name for who does not see it.
    await expect(avatar).toHaveText('BL');
    await expect(item.getByText('Responsável: Bruno Lima')).toHaveCount(1);
    const href = await link.getAttribute('href');

    // The line below the title, away from it.
    const box = await boxOf(item);
    const title = await boxOf(link);
    await page.mouse.click(
      box.x + box.width / 2,
      (title.y + title.height + box.y + box.height) / 2,
    );

    await expect(page).toHaveURL(href!);
    await expect(
      main(page).getByRole('heading', { level: 1, name: MEETING }),
    ).toBeVisible();

    // The avatar of the assignee, at the right of the same line, opens it too.
    await openTasks(page);
    await clickAt(page, avatar);

    await expect(page).toHaveURL(href!);
  });

  test('CA-25 "Nova tarefa" floats at the bottom right', async ({ page }) => {
    await expect(newTask(page)).toHaveCount(1);
    await expect(newTask(page)).toHaveAttribute('href', '/tasks/new');
    expect(
      await newTask(page).evaluate(
        (element) => getComputedStyle(element).position,
      ),
    ).toBe('fixed');
    const box = await boxOf(newTask(page));
    expect(Math.round(PHONE.width - (box.x + box.width))).toBe(16);
    expect(Math.round(PHONE.height - (box.y + box.height))).toBe(16);
    // No line of actions at the top of the content.
    await expect(main(page).locator('[data-slot="page-actions"]')).toBeHidden();
    expect(await violationsOf(page)).toEqual([]);

    await newTask(page).click();

    await expect(page).toHaveURL('/tasks/new');
  });

  test('CA-26 the chips that do not fit scroll sideways, faded at the edge', async ({
    page,
  }) => {
    const tops = await chipLinks(page).evaluateAll((links) =>
      links.map((link) => Math.round(link.getBoundingClientRect().top)),
    );
    expect(tops).toHaveLength(4);
    expect(new Set(tops).size).toBe(1);
    const line = chips(page).locator('[data-slot="status-chips-list"]');
    expect(
      await line.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    ).toBe(true);
    const fade = chips(page).locator('[data-slot="status-chips-fade"]');
    await expect(fade).toBeVisible();

    await line.evaluate((element) => {
      element.scrollLeft = element.scrollWidth;
    });

    await expect(fade).toBeHidden();
    await expect(chip(page, 'Concluída')).toBeInViewport({ ratio: 1 });
  });
});

test.describe('the first use', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(DESKTOP);
  });

  test('CA-36 the first use, for who can invite', async ({ page }) => {
    await signIn(page);

    await openTasks(page);

    await expect(main(page)).toContainText('Nenhuma tarefa ainda');
    await expect(
      main(page).getByRole('link', { name: 'Criar a primeira tarefa' }),
    ).toHaveAttribute('href', '/tasks/new');
    await expect(
      main(page).getByRole('link', { name: 'Convidar o time' }),
    ).toHaveAttribute('href', `/organizations/${FAKE_ORGANIZATION.id}/members`);
    await expect(chips(page)).toHaveCount(0);
    await expect(
      main(page).getByRole('searchbox', { name: 'Buscar tarefas' }),
    ).toHaveCount(0);
    await expect(
      main(page).getByRole('button', { name: /^Ordenação: / }),
    ).toHaveCount(0);
    await expect(newTask(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-37 the first use, for who cannot invite', async ({ page }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await signIn(page, BIA);

    await openTasks(page);

    await expect(
      main(page).getByRole('link', { name: 'Criar a primeira tarefa' }),
    ).toHaveAttribute('href', '/tasks/new');
    await expect(
      main(page).getByRole('link', { name: 'Convidar o time' }),
    ).toHaveCount(0);
  });

  test('the first use on the phone, without the floating button', async ({
    page,
  }) => {
    await signIn(page);
    await page.setViewportSize(PHONE);

    await openTasks(page);

    await expect(
      main(page).getByRole('link', { name: 'Criar a primeira tarefa' }),
    ).toBeVisible();
    await expect(newTask(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });
});

test('a long name of an organization is whole in the breadcrumb', async ({
  page,
}) => {
  const name = 'Associação Brasileira de Desenvolvimento de Software';
  expect(name).toHaveLength(52);
  const id = await createOrganization(name, [{ email: ANA, role: 'owner' }]);
  await page.setViewportSize(DESKTOP);
  await signIn(page);

  await page.goto(`/organizations/${id}`);

  const crumb = main(page)
    .getByRole('navigation', { name: 'Trilha de navegação' })
    .getByRole('link', { name });
  await expect(crumb).toBeVisible();
  expect(
    await crumb.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
});
