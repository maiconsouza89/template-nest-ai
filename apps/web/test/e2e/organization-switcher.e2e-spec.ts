import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
  createOrganization,
  createTask,
  main,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  signUp,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

/** The button of the switcher, at the top of the sidebar, of `name`. */
const switcher = (page: Page, name: string) =>
  sidebar(page).getByRole('button', {
    name: `Organização ativa: ${name}`,
    exact: true,
  });
const menu = (page: Page) => page.getByRole('menu');
const option = (page: Page, name: string) =>
  menu(page).getByRole('menuitemradio', { name });
const shortcut = (page: Page, name: string) =>
  menu(page).getByRole('menuitem', { name });
/** What the button shows: the letters of the avatar and the name. */
async function expectShown(page: Page, name: string, avatar: string) {
  const button = switcher(page, name);
  await expect(button.getByText(avatar, { exact: true })).toBeVisible();
  await expect(button.getByText(name, { exact: true })).toBeVisible();
}
/**
 * The items of the menu are 32px high, as in the frames of the design. The
 * layout height, and not the box on screen, which the zoom of the opening
 * shrinks.
 */
async function expectItemsOfTheFrameHeight(page: Page) {
  const heights = await menu(page)
    .locator('[role^="menuitem"]')
    .evaluateAll((items) =>
      items.map((item) => (item as HTMLElement).offsetHeight),
    );
  expect(new Set(heights)).toEqual(new Set([32]));
}
const taskLink = (page: Page, title: string) =>
  main(page).getByRole('link', { name: title });

/** Makes ana, the owner of Acme, a member of a new Beta, and signs her in with Acme active. */
async function signInToAcmeAndBeta(page: Page) {
  const beta = await createOrganization('Beta', [
    { email: ANA, role: 'member' },
  ]);
  // With several organizations, the login chooses the first: Acme.
  await signIn(page);
  await expect(switcher(page, 'Acme')).toBeVisible();
  return beta;
}

test.describe('the organization switcher', () => {
  test('CA-04 the switcher lists the organizations and the shortcuts', async ({
    page,
  }) => {
    await signInToAcmeAndBeta(page);

    await expectShown(page, 'Acme', 'AC');
    await switcher(page, 'Acme').click();

    await expect(menu(page).getByRole('menuitemradio')).toHaveText([
      'Acme',
      'Beta',
    ]);
    await expect(option(page, 'Acme')).toHaveAttribute('aria-checked', 'true');
    await expect(option(page, 'Beta')).toHaveAttribute('aria-checked', 'false');
    await expect(menu(page).getByRole('menuitem')).toHaveText([
      'Criar organização',
      'Gerenciar organizações',
    ]);
    await expectItemsOfTheFrameHeight(page);
    await expect(shortcut(page, 'Criar organização')).toHaveAttribute(
      'href',
      '/organizations/new',
    );
    await expect(shortcut(page, 'Gerenciar organizações')).toHaveAttribute(
      'href',
      '/organizations',
    );
    expect(await violationsOf(page)).toEqual([]);

    await shortcut(page, 'Gerenciar organizações').click();

    await expect(page).toHaveURL('/organizations');
  });

  test('CA-05 switches the organization by the switcher', async ({ page }) => {
    const beta = await signInToAcmeAndBeta(page);
    await createTask({ title: 'Tarefa da Acme' });
    await createTask({ title: 'Tarefa da Beta', organizationId: beta });
    await page.goto('/tasks');
    await expect(taskLink(page, 'Tarefa da Acme')).toBeVisible();

    await switcher(page, 'Acme').click();
    await option(page, 'Beta').click();

    await expectShown(page, 'Beta', 'BE');
    await expect(page).toHaveURL('/tasks');
    await expect(taskLink(page, 'Tarefa da Beta')).toBeVisible();
    await expect(taskLink(page, 'Tarefa da Acme')).toHaveCount(0);
  });

  test('CA-06 account without an organization', async ({ page }) => {
    // The plain sign-up of the fake API makes no organization.
    await signUp(page);

    await expectShown(page, 'Sem organização', '—');
    await switcher(page, 'Sem organização').click();

    await expect(menu(page).getByRole('menuitem')).toHaveText([
      'Criar organização',
      'Gerenciar organizações',
    ]);
    await expect(menu(page).getByRole('menuitemradio')).toHaveCount(0);
    await expectItemsOfTheFrameHeight(page);
    await expect(shortcut(page, 'Criar organização')).toHaveAttribute(
      'href',
      '/organizations/new',
    );
    expect(await violationsOf(page)).toEqual([]);
  });
});
