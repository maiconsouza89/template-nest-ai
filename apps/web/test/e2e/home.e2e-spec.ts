import { expect, type Page, test } from '@playwright/test';
import {
  accountMenu,
  ANA,
  expectBelow,
  main,
  nameAccount,
  resetAuth,
  setApiState,
  sidebar,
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

const greeting = (page: Page) =>
  page.getByRole('heading', { level: 1, name: 'Olá!' });

test.describe('the home', () => {
  test('CA-18 the home with a session', async ({ page }) => {
    await signIn(page);

    await page.goto('/');

    await expect(greeting(page)).toBeVisible();
    await expect(main(page).getByText(ANA, { exact: true })).toBeVisible();
    await expect(
      main(page).getByRole('link', { name: /^Ver a saúde da API/ }),
    ).toHaveAttribute('href', '/health');
  });

  test('CA-19 the home without a session goes to the login', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page).toHaveURL('/login?next=%2F');
  });

  test('the account menu has the account, the theme and the sign-out, and no violations', async ({
    page,
  }) => {
    await signIn(page);
    await page.goto('/');
    await expect(greeting(page)).toBeVisible();

    await expect(accountMenu(page)).toHaveAccessibleName(
      `Menu da conta: Sem nome ${ANA}`,
    );
    await expect(accountMenu(page).locator('[data-slot="avatar"]')).toHaveText(
      'AN',
    );
    await accountMenu(page).click();

    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem')).toHaveText([
      'Conta',
      'Tema',
      'Sair',
    ]);
    await expect(menu.getByRole('menuitem', { name: 'Conta' })).toHaveAttribute(
      'href',
      '/account',
    );
    expect(await violationsOf(page)).toEqual([]);
  });

  test('with the API down, greets without the email, in the shell', async ({
    page,
  }) => {
    await signIn(page);
    await setApiState('offline');

    await page.goto('/');

    await expect(greeting(page)).toBeVisible();
    await expect(sidebar(page)).toBeVisible();
    await expect(main(page).getByText(ANA, { exact: true })).toHaveCount(0);
    await expect(accountMenu(page)).toHaveAccessibleName('Menu da conta');
  });

  test('greets the account by the first word of its name, with the email below it', async ({
    page,
  }) => {
    await nameAccount(ANA, 'Ana Souza');
    await signIn(page);

    await page.goto('/');

    const named = page.getByRole('heading', { level: 1, name: 'Olá, Ana!' });
    await expect(named).toBeVisible();
    await expectBelow(named, main(page).getByText(ANA, { exact: true }));
  });

  test('greets an account without a name with "Olá!", with the email below it', async ({
    page,
  }) => {
    await signIn(page);

    await page.goto('/');

    await expect(greeting(page)).toBeVisible();
    await expectBelow(
      greeting(page),
      main(page).getByText(ANA, { exact: true }),
    );
  });
});

test.describe('the account menu', () => {
  test('shows the avatar, the name and, below it, the email', async ({
    page,
  }) => {
    await nameAccount(ANA, 'Ana Souza');
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);
    await page.goto('/');

    await expect(accountMenu(page)).toHaveAccessibleName(
      `Menu da conta: Ana Souza ${ANA}`,
    );
    await expect(accountMenu(page).locator('[data-slot="avatar"]')).toHaveText(
      'AS',
    );
    await expectBelow(
      accountMenu(page).getByText('Ana Souza', { exact: true }),
      accountMenu(page).getByText(ANA, { exact: true }),
    );
    expect(await violationsOf(page)).toEqual([]);
  });

  test('shows "Sem nome" in gray, and the email below it, without a name', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);
    await page.goto('/');

    const noName = accountMenu(page).getByText('Sem nome', { exact: true });
    await expect(accountMenu(page).locator('[data-slot="avatar"]')).toHaveText(
      'AN',
    );
    await expect(noName).toHaveClass(/text-muted-foreground/);
    await expectBelow(
      noName,
      accountMenu(page).getByText(ANA, { exact: true }),
    );
    expect(await violationsOf(page)).toEqual([]);
  });
});
