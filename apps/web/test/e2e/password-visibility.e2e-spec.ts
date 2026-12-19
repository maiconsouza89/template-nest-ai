import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
  EDU,
  field,
  fieldError,
  fillLogin,
  invitationRegisterPath,
  invite,
  main,
  password,
  requestResetLink,
  resetAuth,
  resetLink,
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

/** The button at the end of the field of `label`, by its name now. */
const toggleOf = (page: Page, label: string, name: string) =>
  page
    .locator('[data-slot="input-group"]')
    .filter({ has: field(page, label) })
    .getByRole('button', { name, exact: true });

test('CA-32 "Mostrar senha" shows the password in text', async ({ page }) => {
  await page.goto('/login');
  await password(page).fill('senha-da-ana');

  await toggleOf(page, 'Senha', 'Mostrar senha').click();

  await expect(password(page)).toHaveAttribute('type', 'text');
  await expect(password(page)).toHaveValue('senha-da-ana');
  const hide = toggleOf(page, 'Senha', 'Esconder senha');
  await expect(hide).toHaveAttribute('aria-pressed', 'true');
  await expect(toggleOf(page, 'Senha', 'Mostrar senha')).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-33 "Esconder senha" hides the password again', async ({ page }) => {
  await page.goto('/login');
  await password(page).fill('senha-da-ana');
  await toggleOf(page, 'Senha', 'Mostrar senha').click();

  await toggleOf(page, 'Senha', 'Esconder senha').click();

  await expect(password(page)).toHaveAttribute('type', 'password');
  await expect(password(page)).toHaveValue('senha-da-ana');
  const show = toggleOf(page, 'Senha', 'Mostrar senha');
  await expect(show).toHaveAttribute('aria-pressed', 'false');
  await expect(toggleOf(page, 'Senha', 'Esconder senha')).toHaveCount(0);
});

test('a click on "Mostrar senha" keeps the user in the field: no message yet', async ({
  page,
}) => {
  await page.goto('/register');
  await password(page).fill('curta');

  await toggleOf(page, 'Senha', 'Mostrar senha').click();

  await expect(password(page)).toBeFocused();
  await expect(password(page)).toHaveAttribute('type', 'text');
  await expect(fieldError(page, 'Senha')).toHaveCount(0);

  // Tab, to the same button, leaves the field.
  await password(page).press('Tab');

  await expect(fieldError(page, 'Senha')).toHaveText(
    'Use pelo menos 12 caracteres',
  );
});

test('CA-34 every password field of the web has "Mostrar senha"', async ({
  page,
}) => {
  /** Expects the button, hiding the password, at the end of each field. */
  async function expectToggles(labels: string[]) {
    for (const label of labels) {
      await expect(field(page, label)).toHaveAttribute('type', 'password');
      const show = toggleOf(page, label, 'Mostrar senha');
      await expect(show).toBeVisible();
      await expect(show).toHaveAttribute('aria-pressed', 'false');
    }
  }

  await test.step('login', async () => {
    await page.goto('/login');
    await expectToggles(['Senha']);
  });
  await test.step('sign-up', async () => {
    await page.goto('/register');
    await expectToggles(['Senha']);
  });
  await test.step('sign-up from an invitation', async () => {
    await page.goto(invitationRegisterPath(await invite(EDU)));
    await expect(main(page)).toContainText('Crie sua conta para entrar');
    await expectToggles(['Senha']);
  });
  await test.step('reset password', async () => {
    await requestResetLink();
    await page.goto(await resetLink());
    await expectToggles(['Senha nova', 'Confirme a senha nova']);
  });
  await test.step('the Security tab', async () => {
    await signIn(page);
    await page.goto('/account/security');
    await expectToggles(['Senha atual', 'Nova senha', 'Confirmar nova senha']);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-35 no "Mostrar senha", and the login works as before', async ({
    page,
  }) => {
    await page.goto('/login');

    await expect(password(page)).toHaveAttribute('type', 'password');
    await expect(
      page.getByRole('button', { name: 'Mostrar senha' }),
    ).toHaveCount(0);

    await fillLogin(page, ANA);

    await expect(page).toHaveURL('/account');
  });
});
