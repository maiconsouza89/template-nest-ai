import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  animationsEnd,
  BIA,
  accountMenu,
  addMember,
  boxOf,
  clickUntilVisible,
  createOrganization,
  createTask,
  expectBelow,
  invite,
  main,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  signInWithoutJavaScript,
  storeTheme,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => {
  await setApiState('ok');
  await resetAuth();
  await page.setViewportSize({ width: 1440, height: 900 });
});

test.afterAll(() => setApiState('ok'));

const CLOSED_COOKIE = '__Host-Http-getting-started-closed';

// The card is a link named by its title only: the count and the step left
// are its description.
const card = (page: Page) =>
  sidebar(page).getByRole('link', { name: 'Primeiros passos', exact: true });
const closeButton = (page: Page) =>
  sidebar(page).getByRole('button', { name: 'Fechar primeiros passos' });

/** Opens the menu of the active organization and chooses `name` in it. */
async function switchTo(page: Page, name: string) {
  await sidebar(page)
    .getByRole('button', { name: /^Organização ativa: / })
    .click();
  await page.getByRole('menu').getByRole('menuitemradio', { name }).click();
  await expect(
    sidebar(page).getByRole('button', { name: `Organização ativa: ${name}` }),
  ).toBeVisible();
}

/**
 * Opens the tasks of `name`, up to the list and the account menu: the
 * card, streamed with the sidebar, has had the time to show.
 */
async function openTasksOf(page: Page, name = 'Acme') {
  await page.goto('/tasks');
  await expect(
    main(page).getByRole('heading', { level: 1, name: `Tarefas da ${name}` }),
  ).toBeVisible();
  await expect(accountMenu(page)).toBeVisible();
}

/** The card of `done` of 3, with `left` the step left. */
async function expectCard(page: Page, done: number, left: string) {
  await expect(card(page)).toBeVisible();
  await expect(card(page)).toHaveAccessibleDescription(
    `${done} de 3 Falta: ${left}`,
  );
  await expect(card(page)).toContainText(`${done} de 3`);
  await expect(card(page)).toContainText(`Falta: ${left}`);
}

/**
 * Closes the card, with JavaScript: it leaves the page with no reload. The
 * button of the command palette shows once React has taken the page over,
 * before which the click would post the form and load the page again.
 */
async function closeCard(page: Page) {
  await expect(
    sidebar(page).getByRole('button', { name: 'Buscar…' }),
  ).toBeVisible();
  await page.evaluate(() => {
    (window as { notReloaded?: boolean }).notReloaded = true;
  });

  await closeButton(page).click();

  await expect(card(page)).toHaveCount(0);
  expect(
    await page.evaluate(
      () => (window as { notReloaded?: boolean }).notReloaded,
    ),
  ).toBe(true);
}

const closedCookie = async (page: Page) =>
  (await page.context().cookies()).find(({ name }) => name === CLOSED_COOKIE);

test.describe('the card of the getting started', () => {
  test('CA-67: the owner sees "1 de 3" and the card leads to Convites', async ({
    page,
  }) => {
    await signIn(page);
    await openTasksOf(page);

    await expectCard(page, 1, 'convidar o time');
    await expect(card(page)).toHaveAttribute(
      'href',
      '/getting-started?step=invitations',
    );
    await expectBelow(card(page), accountMenu(page));

    await card(page).click();

    await expect(page).toHaveURL('/getting-started?step=invitations');
  });

  test('CA-68: the card leaves once every step is done', async ({ page }) => {
    await invite(BIA);
    await signIn(page);
    await openTasksOf(page);
    // Acme already has a name of its own, and now an invitation.
    await expectCard(page, 2, 'criar a primeira tarefa');
    await expect(card(page)).toHaveAttribute(
      'href',
      '/getting-started?step=task',
    );

    await createTask({ title: 'Agendar reunião' });
    await page.reload();
    await expect(
      main(page).getByRole('link', { name: 'Agendar reunião' }),
    ).toBeVisible();
    await expect(accountMenu(page)).toBeVisible();

    await expect(card(page)).toHaveCount(0);
  });

  test('CA-69: closing the card hides it, also after a reload', async ({
    page,
  }) => {
    await signIn(page);
    await openTasksOf(page);
    await expect(card(page)).toBeVisible();

    await closeCard(page);
    await page.reload();
    await openTasksOf(page);

    await expect(card(page)).toHaveCount(0);
    expect(await closedCookie(page)).toMatchObject({
      value: FAKE_ORGANIZATION.id,
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
      path: '/',
    });
  });

  test('CA-70: the card closed in Acme shows in Pessoal', async ({ page }) => {
    await createOrganization('Pessoal', [{ email: ANA, role: 'owner' }]);
    await signIn(page);
    await openTasksOf(page);
    await closeCard(page);

    await switchTo(page, 'Pessoal');
    await openTasksOf(page, 'Pessoal');

    // Pessoal has a name of its own, and nothing else.
    await expectCard(page, 1, 'convidar o time');

    await switchTo(page, 'Acme');
    await openTasksOf(page);

    await expect(card(page)).toHaveCount(0);
  });

  test('CA-71: an admin does not see the card', async ({ page, browser }) => {
    await signIn(page);
    await openTasksOf(page);
    await expect(card(page)).toBeVisible();

    await addMember(FAKE_ORGANIZATION.id, BIA, 'admin');
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
    });
    const bia = await context.newPage();
    await signIn(bia, BIA);
    await openTasksOf(bia);

    await expect(card(bia)).toHaveCount(0);
    await context.close();
  });

  test('the card of an organization with the name of the sign-up has the step Organização left', async ({
    page,
  }) => {
    await createOrganization('Minha organização', [
      { email: ANA, role: 'owner' },
    ]);
    await signIn(page);
    await switchTo(page, 'Minha organização');
    await openTasksOf(page, 'Minha organização');

    await expectCard(page, 0, 'nomear a organização');
    await expect(card(page)).toHaveAttribute(
      'href',
      '/getting-started?step=organization',
    );
  });

  test('the card leaves the strip of icons of the sidebar collapsed', async ({
    page,
  }) => {
    await signIn(page);
    await openTasksOf(page);
    await expect(card(page)).toBeVisible();
    const toggle = (name: string) =>
      main(page).getByRole('button', { name, exact: true });

    await clickUntilVisible(toggle('Recolher menu'), toggle('Abrir menu'));
    await expect(card(page)).toBeHidden();

    await toggle('Abrir menu').click();
    await expect(card(page)).toBeVisible();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`the card has no violations, in the ${theme} theme`, async ({
      page,
    }) => {
      await storeTheme(page, theme);
      await signIn(page);
      await openTasksOf(page);
      await expect(card(page)).toBeVisible();

      expect(await violationsOf(page)).toEqual([]);
    });
  }
});

test.describe('the card of the getting started on the phone', () => {
  const menuPanel = (page: Page) =>
    page.getByRole('dialog', { name: 'Menu lateral' });

  test('shows in the drawer of the menu, with a close button of 44px', async ({
    page,
  }) => {
    await signIn(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tasks');

    await clickUntilVisible(
      page
        .getByRole('banner')
        .getByRole('button', { name: 'Abrir menu', exact: true }),
      menuPanel(page),
    );

    const phoneCard = menuPanel(page).getByRole('link', {
      name: 'Primeiros passos',
      exact: true,
    });
    await expect(phoneCard).toBeVisible();
    // The drawer slides in: halfway, a side of 44px measures 43.99998.
    await animationsEnd(page);
    const close = await boxOf(
      menuPanel(page).getByRole('button', { name: 'Fechar primeiros passos' }),
    );
    expect([close.width, close.height]).toEqual([44, 44]);
    expect(await violationsOf(page)).toEqual([]);
  });
});

// The card streams in the sidebar, as the account menu: without
// JavaScript, the browser does not swap a boundary in, and neither shows.
// Its close button is a form all the same, which posts before React takes
// the page over: with the bundles of React blocked, the inline scripts of
// the stream still show the card, and nothing hydrates it.
test.describe('the card of the getting started before React takes the page over', () => {
  test('CA-69: closing the card posts the form, and the page comes back without it', async ({
    page,
  }) => {
    await signIn(page);
    await page.route('**/_next/static/**/*.js', (route) => route.abort());
    await openTasksOf(page);
    await expect(card(page)).toBeVisible();

    // The form posts, and the answer is the page again.
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          new URL(response.url()).pathname === '/tasks',
      ),
      closeButton(page).click(),
    ]);
    await page.waitForLoadState();

    await expect(page).toHaveURL('/tasks');
    await expect(accountMenu(page)).toBeVisible();
    await expect(card(page)).toHaveCount(0);
    await openTasksOf(page);
    await expect(card(page)).toHaveCount(0);
  });
});

test.describe('the card of the getting started without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the page works without the card, as without the account menu', async ({
    page,
  }) => {
    // The login lands on the account, which works without JavaScript.
    await signInWithoutJavaScript(page);

    await expect(
      main(page).getByRole('heading', { level: 1, name: 'Sua conta' }),
    ).toBeVisible();
    await expect(accountMenu(page)).toHaveCount(0);
    await expect(card(page)).toHaveCount(0);
  });
});
