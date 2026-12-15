import { expect, type Page, test } from '@playwright/test';
import { taskCursor } from '../fake-api';
import {
  ANA,
  createOrganization,
  createTask,
  header,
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

/** The name of the active organization, in the header: `name`'s, when given. */
const activeOrganization = (page: Page, name?: string) =>
  header(page).getByRole('button', {
    name: name ? `Organização ativa: ${name}` : /^Organização ativa: /,
  });
const menu = (page: Page) => page.getByRole('menu');
const option = (page: Page, name: string) =>
  menu(page).getByRole('menuitemradio', { name });
const listHeading = (page: Page, name: string) =>
  main(page).getByRole('heading', { level: 1, name: `Tarefas da ${name}` });
const taskLink = (page: Page, title: string) =>
  main(page).getByRole('link', { name: title });

/**
 * Makes ana, the owner of Acme, a member of a new Globex too, with a task in
 * each, and signs her in with Acme active. The ids of the tasks.
 */
async function signInToAcmeAndGlobex(page: Page) {
  const globex = await createOrganization('Globex', [
    { email: ANA, role: 'member' },
  ]);
  const acmeTask = await createTask({ title: 'Tarefa da Acme' });
  const globexTask = await createTask({
    title: 'Tarefa da Globex',
    organizationId: globex,
  });
  // With several organizations, the login chooses the first: Acme.
  await signIn(page);
  await expect(activeOrganization(page, 'Acme')).toContainText('Acme');
  return { acmeTask: acmeTask.id, globexTask: globexTask.id };
}

/** Opens the menu of the header and chooses `name` in it. */
async function switchTo(page: Page, name: string) {
  await activeOrganization(page).click();
  await option(page, name).click();
}

/** The list of the tasks, of Globex now: the header and the list say so. */
async function expectGlobexList(page: Page) {
  await expect(page).toHaveURL('/tasks');
  await expect(activeOrganization(page, 'Globex')).toContainText('Globex');
  await expect(listHeading(page, 'Globex')).toBeVisible();
  await expect(taskLink(page, 'Tarefa da Globex')).toBeVisible();
  await expect(taskLink(page, 'Tarefa da Acme')).toHaveCount(0);
}

test.describe('switching the active organization', () => {
  test('CA-06: switches the active organization from the header', async ({
    page,
  }) => {
    await signInToAcmeAndGlobex(page);
    await page.goto('/tasks');
    await expect(taskLink(page, 'Tarefa da Acme')).toBeVisible();

    await activeOrganization(page, 'Acme').click();

    await expect(menu(page).getByRole('menuitemradio')).toHaveText([
      'Acme',
      'Globex',
    ]);
    await expect(option(page, 'Acme')).toHaveAttribute('aria-checked', 'true');
    await expect(option(page, 'Globex')).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(await violationsOf(page)).toEqual([]);

    await option(page, 'Globex').click();

    await expectGlobexList(page);
  });

  test('CA-07: switching in the page of a task goes to the list', async ({
    page,
  }) => {
    const { acmeTask } = await signInToAcmeAndGlobex(page);
    await page.goto(`/tasks/${acmeTask}`);
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(
      'Tarefa da Acme',
    );

    await switchTo(page, 'Globex');

    await expectGlobexList(page);
  });

  test('switching in the page of a new task goes to the list', async ({
    page,
  }) => {
    await signInToAcmeAndGlobex(page);
    await page.goto('/tasks/new');

    await switchTo(page, 'Globex');

    await expectGlobexList(page);
  });

  test('switching in the list keeps the tab and the order, and leaves the search and the page out', async ({
    page,
  }) => {
    const { acmeTask } = await signInToAcmeAndGlobex(page);
    await page.goto(
      `/tasks?status=doing&q=relat&sort=oldest&cursor=${taskCursor('oldest', { id: acmeTask, dueAt: null })}`,
    );

    await switchTo(page, 'Globex');

    await expect(page).toHaveURL('/tasks?status=doing&sort=oldest');
    await expect(listHeading(page, 'Globex')).toBeVisible();
  });

  test('switching outside the tasks stays in the page', async ({ page }) => {
    await signInToAcmeAndGlobex(page);
    await page.goto('/organizations');

    await switchTo(page, 'Globex');

    await expect(activeOrganization(page, 'Globex')).toContainText('Globex');
    await expect(page).toHaveURL('/organizations');
  });

  test('choosing the active one only closes the menu', async ({ page }) => {
    await signInToAcmeAndGlobex(page);
    await page.goto('/organizations');
    const posts: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'POST') posts.push(request.url());
    });

    await switchTo(page, 'Acme');

    await expect(menu(page)).toHaveCount(0);
    await expect(activeOrganization(page, 'Acme')).toContainText('Acme');
    expect(posts).toEqual([]);
  });

  test('the menu opens and chooses by the keyboard', async ({ page }) => {
    await signInToAcmeAndGlobex(page);
    await page.goto('/organizations');

    await activeOrganization(page, 'Acme').focus();
    await page.keyboard.press('Enter');
    await expect(menu(page)).toBeVisible();
    await expect(option(page, 'Acme')).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(option(page, 'Globex')).toBeFocused();
    await page.keyboard.press('Enter');

    await expect(activeOrganization(page, 'Globex')).toContainText('Globex');
  });
});
