import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  accountMenu,
  ANA,
  BIA,
  fieldError,
  field,
  fillLogin,
  formAlert,
  main,
  menuItem,
  nameAccount,
  openAccountMenu,
  requestsTo,
  resetAuth,
  setApiState,
  setSystemRole,
  signIn,
  signUp,
  storeTheme,
  unverifyEmail,
  violationsOf,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const SAVED = 'Perfil salvo';
const NO_SCRIPT = 'Para gerenciar a conta, ligue o JavaScript do navegador.';
// Signed up through the form: none of the accounts of the fake API.
const ANA_SOUZA = 'ana.souza@example.com';

// A `<header>` in `main` is not a landmark: by its tag, the one of the
// person, not the bar at the top.
const accountHeader = (page: Page) =>
  main(page)
    .locator('header')
    .filter({ has: page.locator('[data-slot="person-name"]'), visible: true });
const tabs = (page: Page) =>
  page.getByRole('navigation', { name: 'Seções da conta' });
const tab = (page: Page, name: string) =>
  tabs(page).getByRole('link', { name, exact: true });
const nameField = (page: Page) => field(page, 'Nome');
const save = (page: Page) =>
  main(page).getByRole('button', { name: 'Salvar' }).filter({ visible: true });
const greeting = (page: Page) => page.getByRole('heading', { level: 1 });

/** Expects the tab of `name` marked as the one in sight, and only it. */
async function expectCurrentTab(page: Page, name: string) {
  for (const each of ['Perfil', 'Segurança', 'Zona de perigo']) {
    if (each === name) {
      await expect(tab(page, each)).toHaveAttribute('aria-current', 'page');
    } else {
      await expect(tab(page, each)).not.toHaveAttribute('aria-current');
    }
  }
}

/** Signs `account` up through the form, then takes its name away. */
async function signUpWithoutName(page: Page, account: string = ANA_SOUZA) {
  await signUp(page, account);
  await nameAccount(account, null);
  await page.goto('/account');
}

test('CA-24 (005-conta-redesign): the tabs of the area of the account', async ({
  page,
}) => {
  await nameAccount(ANA, 'Ana Souza');
  await signIn(page);
  await page.goto('/');

  await openAccountMenu(page);
  await menuItem(page, 'Conta').click();

  await expect(page).toHaveURL('/account');
  await expect(accountHeader(page)).toContainText('Ana Souza');
  await expect(accountHeader(page)).toContainText(ANA);
  await expect(accountHeader(page).locator('[data-slot="avatar"]')).toHaveText(
    'AS',
  );
  await expect(tabs(page).getByRole('link')).toHaveText([
    'Perfil',
    'Segurança',
    'Zona de perigo',
  ]);
  await expectCurrentTab(page, 'Perfil');
});

test('CA-25 (005-conta-redesign): saves the name in the tab Profile', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account');
  await expect(accountHeader(page)).toContainText('Sem nome');

  await nameField(page).fill('Ana Souza');
  await save(page).click();

  await expect(visibleText(page, SAVED)).toBeVisible();
  await expect(page).toHaveURL('/account?notice=profile-saved');
  await expect(accountHeader(page)).toContainText('Ana Souza');
  await expect(accountHeader(page)).not.toContainText('Sem nome');
  await expect(accountMenu(page)).toHaveAccessibleName(
    `Menu da conta: Ana Souza ${ANA}`,
  );
  await expect(nameField(page)).toHaveValue('Ana Souza');
  await expect(save(page)).toBeDisabled();

  await page.goto('/');
  await expect(greeting(page)).toHaveText('Olá, Ana!');
});

test('CA-26 (005-conta-redesign): the account without a name', async ({
  page,
}) => {
  await signUpWithoutName(page);

  await expect(accountHeader(page)).toContainText('Sem nome');
  await expect(accountHeader(page)).toContainText(ANA_SOUZA);
  await expect(accountHeader(page).locator('[data-slot="avatar"]')).toHaveText(
    'AN',
  );
  await expect(accountMenu(page)).toHaveAccessibleName(
    `Menu da conta: Sem nome ${ANA_SOUZA}`,
  );
  await expect(accountMenu(page).locator('[data-slot="avatar"]')).toHaveText(
    'AN',
  );
  await expect(nameField(page)).toHaveValue('');
  await expect(save(page)).toBeDisabled();
  await nameField(page).fill('Ana');
  await expect(save(page)).toBeEnabled();
  await nameField(page).fill('');
  await expect(save(page)).toBeDisabled();

  await page.goto('/');
  await expect(greeting(page)).toHaveText('Olá!');
});

test('CA-28 (005-conta-redesign): the role in the system in the tab Profile', async ({
  page,
}) => {
  await setSystemRole(ANA, 'admin');
  await signIn(page, ANA);
  await page.goto('/account');
  await expect(
    accountHeader(page).getByText('Administrador do sistema', { exact: true }),
  ).toBeVisible();

  await page.context().clearCookies();
  await signIn(page, BIA);
  await page.goto('/account');
  await expect(accountHeader(page)).toContainText(BIA);
  await expect(main(page).getByText('Administrador do sistema')).toHaveCount(0);
  await expect(main(page).getByText('Administrador')).toHaveCount(0);
  await expect(main(page).getByText('Usuário')).toHaveCount(0);
  await expect(main(page).getByText('Papel')).toHaveCount(0);
});

test('shows the email only to read, and when the account was created', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account');

  await expect(field(page, 'Email')).toHaveValue(ANA);
  await expect(field(page, 'Email')).toBeDisabled();
  await expect(
    visibleText(page, 'Ainda não é possível trocar o email.'),
  ).toBeVisible();
  await expect(visibleText(page, 'Conta criada em 01/12/2026')).toBeVisible();
});

test('marks an email that is still to be verified, by the email of the header', async ({
  page,
}) => {
  await unverifyEmail(ANA);
  await signIn(page);
  await page.goto('/account');

  await expect(
    accountHeader(page).getByText('Email não verificado', { exact: true }),
  ).toBeVisible();
  await expect(visibleText(page, 'Confirme seu email')).toBeVisible();
  await expect(
    main(page).getByRole('button', { name: 'Reenviar' }),
  ).toBeVisible();
});

for (const [what, name] of [
  ['an empty name', ''],
  ['a name of spaces alone', '   '],
] as const) {
  test(`asks for the name, and saves nothing, for ${what}`, async ({
    page,
  }) => {
    await nameAccount(ANA, 'Ana Souza');
    await signIn(page);
    await page.goto('/account');

    await nameField(page).fill(name);
    await save(page).click();

    await expect(fieldError(page, 'Nome')).toHaveText('Informe o seu nome');
    await expect(formAlert(page)).toContainText(
      'Corrija o campo para salvar o perfil',
    );
    await expect(visibleText(page, SAVED)).toHaveCount(0);
    expect(
      (await requestsTo('/api/v1/users/me')).filter(
        ({ method }) => method === 'PATCH',
      ),
    ).toEqual([]);
    await page.reload();
    await expect(accountHeader(page)).toContainText('Ana Souza');
  });
}

test('shows the refusal of the API for a name over 100 characters', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account');
  // The attribute stops what is typed at 100: past it, only by the DOM.
  await expect(nameField(page)).toHaveAttribute('maxlength', '100');
  await nameField(page).evaluate((input: HTMLInputElement) => {
    input.removeAttribute('maxlength');
  });

  await nameField(page).fill('a'.repeat(101));
  await save(page).click();

  await expect(fieldError(page, 'Nome')).toHaveText(
    'Use um nome de 1 a 100 caracteres',
  );
  await expect(visibleText(page, SAVED)).toHaveCount(0);
});

test.describe('the tabs Security and Danger zone', () => {
  for (const [path, name] of [
    ['/account/security', 'Segurança'],
    ['/account/danger', 'Zona de perigo'],
  ] as const) {
    test(`${name} has the header and the tabs, marked`, async ({ page }) => {
      await nameAccount(ANA, 'Ana Souza');
      await signIn(page);
      await page.goto('/account');

      await tab(page, name).click();

      await expect(page).toHaveURL(path);
      await expect(accountHeader(page)).toContainText('Ana Souza');
      await expectCurrentTab(page, name);
      await expect(page).toHaveTitle(/Sua conta/);
    });
  }

  for (const path of ['/account', '/account/security', '/account/danger']) {
    test(`${path} goes to the login without a session, and back`, async ({
      page,
    }) => {
      await page.goto(path);
      await expect(page).toHaveURL(`/login?next=${encodeURIComponent(path)}`);

      await fillLogin(page, ANA);

      await expect(page).toHaveURL(path);
      await expect(tabs(page)).toBeVisible();
    });
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows the area, and saves the name', async ({ page }) => {
    // Not `signIn()`: it waits on what needs JavaScript.
    await page.goto('/login');
    await fillLogin(page, ANA);
    await expect(page).toHaveURL('/account');

    await expect(accountHeader(page)).toContainText('Sem nome');
    await expectCurrentTab(page, 'Perfil');
    // Enabled: without JavaScript nothing would enable it.
    await expect(save(page)).toBeEnabled();
    await nameField(page).fill('Ana Souza');
    await save(page).click();

    await expect(page).toHaveURL('/account?notice=profile-saved');
    await expect(visibleText(page, SAVED)).toBeVisible();
    await expect(accountHeader(page)).toContainText('Ana Souza');
  });

  for (const [path, name] of [
    ['/account/security', 'Segurança'],
    ['/account/danger', 'Zona de perigo'],
  ] as const) {
    test(`${name} tells to turn JavaScript on`, async ({ page }) => {
      await page.goto('/login');
      await fillLogin(page, ANA);
      await expect(page).toHaveURL('/account');

      await page.goto(path);

      await expect(accountHeader(page)).toContainText(ANA);
      await expectCurrentTab(page, name);
      await expect(visibleText(page, NO_SCRIPT)).toBeVisible();
    });
  }

  test('the tab Profile does not tell to turn JavaScript on', async ({
    page,
  }) => {
    await page.goto('/login');
    await fillLogin(page, ANA);
    await expect(page).toHaveURL('/account');

    await expect(page.getByText(NO_SCRIPT)).toHaveCount(0);
  });
});

/** Whether the text of `line` does not fit, and is cut. */
const isCut = (line: Locator) =>
  line.evaluate((element) => element.scrollWidth > element.clientWidth);

test('on a phone, the tabs scroll sideways and the tab Profile fits', async ({
  page,
}) => {
  await signIn(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/account');

  await expect(tab(page, 'Perfil')).toBeInViewport();
  const scrolls = await tabs(page).evaluate(
    (nav) => getComputedStyle(nav).overflowX,
  );
  expect(scrolls).toBe('auto');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(save(page)).toBeInViewport();
});

test('the longest name and email are cut with an ellipsis, and do not push the tabs', async ({
  page,
}) => {
  const longName = 'Ana '.repeat(25).trim().padEnd(100, 'a');
  const longEmail = `${'ana.souza.'.repeat(8)}longo@example.com`;
  expect(longName).toHaveLength(100);
  await signUp(page, longEmail);
  await nameAccount(longEmail, longName);

  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/account');
    const name = accountHeader(page).locator('[data-slot="person-name"]');
    const email = accountHeader(page).locator('[data-slot="person-email"]');
    await expect(name).toHaveText(longName);
    expect(await isCut(name)).toBe(true);
    expect(await isCut(email)).toBe(true);
    await expect(tab(page, 'Perfil')).toBeInViewport();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

for (const theme of ['light', 'dark'] as const) {
  test(`the tab Profile has no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    test.slow();
    await storeTheme(page, theme);
    // Without a name: "Sem nome" in gray, in the header and in the menu.
    await signIn(page);

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/account');
      await expect(nameField(page)).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);

      await nameField(page).fill('   ');
      await save(page).click();
      await expect(fieldError(page, 'Nome')).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);

      await nameField(page).fill('Ana Souza');
      await save(page).click();
      await expect(visibleText(page, SAVED)).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);

      await nameAccount(ANA, null);
    }
  });
}
