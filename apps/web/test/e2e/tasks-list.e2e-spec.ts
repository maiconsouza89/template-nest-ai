import { expect, type Locator, type Page, test } from '@playwright/test';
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
  nameAccount,
  resetAuth,
  setApiState,
  signIn,
  signUpWithoutOrganization,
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
/** The row of the task of `title`, in the table. */
const rowOf = (page: Page, title: string) =>
  rows(page).filter({ has: page.getByRole('link', { name: title }) });
/** The item of the task of `title`, in the list of the phone. */
const itemOf = (page: Page, title: string) =>
  main(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('link', { name: title }) });

/**
 * Yesterday, at `time` in Brasília, by default 23:59, a due date without a
 * time: one that passed. Relative to today, since the server, which tells
 * what is overdue, runs on the real clock.
 */
function yesterdayInBrasilia(time = '23:59'): string {
  // The date of today in Brasília, as `aaaa-mm-dd`.
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());
  const yesterday = new Date(`${today}T${time}:00-03:00`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  return yesterday.toISOString();
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

/**
 * `inner` whole within `outer`, less its padding: neither cut nor out of
 * its place. Under a pixel of rounding.
 */
async function expectInside(inner: Locator, outer: Locator) {
  const box = await boxOf(inner);
  const padding = await outer.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      left: parseFloat(style.paddingLeft),
      right: parseFloat(style.paddingRight),
    };
  });
  const frame = await boxOf(outer);
  expect(box.x).toBeGreaterThanOrEqual(frame.x + padding.left - 1);
  expect(box.x + box.width).toBeLessThanOrEqual(
    frame.x + frame.width - padding.right + 1,
  );
}

/** `left` ends before `right` starts. */
async function expectBefore(left: Locator, right: Locator) {
  const [a, b] = [await boxOf(left), await boxOf(right)];
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + 1);
}

test.describe('the list of the tasks', () => {
  test('CA-08: the table shows the title, the status, the assignee, the due date and the author', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await nameAccount(ANA, 'Ana Souza');
    const report = await createTask({
      title: 'Escrever o relatório',
      status: 'todo',
      assignee: BIA,
      // 23:59 in Brasília: only the date.
      dueAt: '2027-12-25T02:59:00.000Z',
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
    // The assignee by the name, or "Sem nome"; the author by the avatar.
    await expect(cells.nth(2).locator('[data-slot=avatar]')).toHaveText('BI');
    await expect(cells.nth(2)).toHaveText('BISem nome');
    await expect(cells.nth(3)).toHaveText('24/12/2027');
    await expect(cells.nth(4).locator('[data-slot=avatar]')).toHaveText('AS');
    await expect(cells.nth(4)).toHaveText('AS');
    expect(await violationsOf(page)).toEqual([]);

    // The whole name and email, in a tooltip inside the page.
    await cells.nth(2).getByText('Sem nome').hover();

    // The popup of Base UI has no role: found by its slot, as in the shell.
    const tooltip = main(page).locator('[data-slot="tooltip-content"]');
    await expect(tooltip).toHaveText(BIA);
    expect(await violationsOf(page)).toEqual([]);

    await cells.nth(4).locator('[data-slot=avatar]').hover();

    await expect(tooltip).toHaveText(`Ana Souza${ANA}`);
  });

  test('CA-15: a past due date of a task not done shows "Vencido"', async ({
    page,
  }) => {
    const dueAt = yesterdayInBrasilia();
    await createTask({ title: 'Atrasada', status: 'todo', dueAt });
    await createTask({ title: 'Feita', status: 'done', dueAt });
    await signIn(page);

    await page.goto('/tasks');

    const late = rowOf(page, 'Atrasada').getByRole('cell').nth(3);
    await expect(late).toHaveText(/^\d{2}\/\d{2}\/\d{4} Vencido$/);
    await expect(late.locator('.text-destructive')).toBeVisible();
    await expect(rowOf(page, 'Feita').getByRole('cell').nth(3)).toHaveText(
      /^\d{2}\/\d{2}\/\d{4}$/,
    );
    await expect(rowOf(page, 'Feita')).not.toContainText('Vencido');
    expect(await violationsOf(page)).toEqual([]);
  });

  test('a past due date with a time fits its place, with "Vencido", on the computer and on the phone', async ({
    page,
  }) => {
    // The widest due date: a day, a time and "Vencido".
    const { id } = await createTask({
      title: 'Atrasada',
      status: 'todo',
      dueAt: yesterdayInBrasilia('08:08'),
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);

    await page.goto('/tasks');

    const cells = rowOf(page, 'Atrasada').getByRole('cell');
    const due = cells.nth(3);
    await expect(due).toHaveText(/^\d{2}\/\d{2}\/\d{4} 08:08 Vencido$/);
    await expectInside(due.getByText('Vencido'), due);
    await expectInside(due.locator('time'), due);
    // Nothing of it under the column of the author.
    await expectBefore(due.getByText('Vencido'), cells.nth(4));

    await page.setViewportSize({ width: 390, height: 844 });
    const item = itemOf(page, 'Atrasada');
    await expect(item).toContainText('08:08 Vencido');
    await expectInside(item.getByText('Vencido'), item);
    await expectInside(item.locator('time'), item);

    await page.goto(`/tasks/${id}`);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const summary = main(page).locator('dd').filter({ hasText: 'Vencido' });
      await expect(summary).toContainText('08:08 Vencido');
      await expectInside(summary.getByText('Vencido'), summary);
    }
  });

  test('CA-16: on a phone, the list shows each task in an item, without a table', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    const report = await createTask({
      title: 'Escrever o relatório',
      status: 'todo',
      assignee: BIA,
      // 23:59 in Brasília: only the date.
      dueAt: '2027-12-25T02:59:00.000Z',
    });
    await signIn(page);
    // After the login: on a phone, the sidebar it checks is closed.
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/tasks');

    await expect(main(page).getByRole('table')).toHaveCount(0);
    const item = itemOf(page, 'Escrever o relatório');
    await expect(item).toHaveCount(1);
    await expect(
      item.getByRole('link', { name: 'Escrever o relatório' }),
    ).toHaveAttribute('href', `/tasks/${report.id}`);
    await expect(item).toContainText('A fazer');
    // The assignee by the avatar, named for who does not see it.
    await expect(item.locator('[data-slot=avatar]')).toHaveText('BI');
    await expect(item).toContainText('Responsável: Sem nome');
    await expect(item).toContainText('24/12/2027');
    // The chips scroll sideways: the last one is reached.
    const done = main(page)
      .getByRole('navigation', { name: 'Status das tarefas' })
      .getByRole('link', { name: /^Concluída/ });
    await done.scrollIntoViewIfNeeded();
    await expect(done).toBeInViewport();
    expect(await violationsOf(page)).toEqual([]);
  });

  test('lists the tasks of the active organization, the newest first', async ({
    page,
  }) => {
    const report = await createTask({
      title: 'Escrever o relatório',
      status: 'todo',
      dueAt: '2027-12-24T12:00:00.000Z',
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
    await expect(rows(page).nth(1)).toContainText('24/12/2027 09:00');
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
    const first = main(page).getByRole('link', {
      name: 'Criar a primeira tarefa',
    });
    await expect(first).toHaveAttribute('href', '/tasks/new');
    await expect(newTask(page)).toHaveCount(0);
    await expect(main(page).getByRole('table')).toHaveCount(0);
    await expect(
      main(page).getByRole('navigation', { name: 'Status das tarefas' }),
    ).toHaveCount(0);
    await expect(
      main(page).getByRole('searchbox', { name: 'Buscar tarefas' }),
    ).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);

    await first.click();

    await expect(page).toHaveURL('/tasks/new');
  });

  test('tells when the account has no organization', async ({ page }) => {
    await signUpWithoutOrganization(page);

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
