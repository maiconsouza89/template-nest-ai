import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
  email,
  emailsTo,
  fieldError,
  fillLogin,
  formAlert,
  main,
  requestResetLink,
  requestsTo,
  resetAuth,
  resetLink,
  setApiState,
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

const NEW_PASSWORD = 'senha-nova-456';
const SENT =
  'Se houver uma conta com esse email, enviamos um link para redefinir a senha';

const field = (page: Page, label: string) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });
const newPassword = (page: Page) => field(page, 'Senha nova');
const confirmation = (page: Page) => field(page, 'Confirme a senha nova');
const sendLink = (page: Page) =>
  page.getByRole('button', { name: 'Enviar link' });
const change = (page: Page) =>
  page.getByRole('button', { name: 'Trocar senha' });

/** Asks for a reset link through the page, and waits for the answer. */
async function askForLink(page: Page) {
  await page.goto('/forgot-password');
  await email(page).fill(ANA);
  await sendLink(page).click();
  await expect(visibleText(page, SENT)).toBeVisible();
}

/** Fills the form of the reset link the browser is on, and submits it. */
async function fillNewPassword(
  page: Page,
  secret = NEW_PASSWORD,
  repeated = secret,
) {
  await newPassword(page).fill(secret);
  await confirmation(page).fill(repeated);
  await change(page).click();
}

test.describe('asking for the link', () => {
  test('the link of the login works after leaving an invalid email', async ({
    page,
  }) => {
    await page.goto('/login');
    await email(page).fill('ana@');

    await main(page).getByRole('link', { name: 'Esqueci a senha' }).click();

    await expect(page).toHaveURL('/forgot-password');
  });

  test('the login leads to it, and the link is mailed', async ({ page }) => {
    await page.goto('/login');

    await main(page).getByRole('link', { name: 'Esqueci a senha' }).click();
    await expect(page).toHaveURL('/forgot-password');
    await email(page).fill(ANA);
    await sendLink(page).click();

    await expect(visibleText(page, SENT)).toBeVisible();
    expect(await emailsTo(ANA, 'password-reset')).toHaveLength(1);
  });

  test('asks to wait after too many links', async ({ page }) => {
    for (let sent = 0; sent < 5; sent++) await requestResetLink();
    await page.goto('/forgot-password');

    await email(page).fill(ANA);
    await sendLink(page).click();

    await expect(formAlert(page)).toContainText(
      'Aguarde alguns minutos para pedir outro link',
    );
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('asks for the link', async ({ page }) => {
      await askForLink(page);

      expect(await emailsTo(ANA, 'password-reset')).toHaveLength(1);
    });
  });
});

test.describe('setting the new password', () => {
  test('changes it, mails the notice, and the login takes the new one', async ({
    page,
  }) => {
    await requestResetLink();
    await page.goto(await resetLink());

    await fillNewPassword(page);

    await expect(page).toHaveURL('/login?notice=password-reset');
    await expect(
      visibleText(page, 'Senha alterada. Entre com a senha nova'),
    ).toBeVisible();
    expect(await emailsTo(ANA, 'password-changed')).toHaveLength(1);
    await fillLogin(page, ANA, NEW_PASSWORD);
    await expect(page).toHaveURL('/account');
  });

  test('points at a confirmation that does not match, and empties both', async ({
    page,
  }) => {
    await requestResetLink();
    await page.goto(await resetLink());

    await fillNewPassword(page, NEW_PASSWORD, 'senha-nova-789');

    await expect(fieldError(page, 'Confirme a senha nova')).toHaveText(
      'As senhas não conferem',
    );
    await expect(newPassword(page)).toHaveValue('');
    await expect(confirmation(page)).toHaveValue('');
    expect(await requestsTo('/api/v1/auth/password/reset')).toHaveLength(0);
  });

  test('the page of the link does not leak the token', async ({ page }) => {
    const response = await page.goto('/reset-password?token=any');

    expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  });
});

test.describe('accessibility', () => {
  test('the page that asks for the link has no violation', async ({ page }) => {
    await page.goto('/forgot-password');

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page that asks for the link has no violation with an error', async ({
    page,
  }) => {
    await page.goto('/forgot-password');
    await sendLink(page).click();
    await expect(formAlert(page)).toBeFocused();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page that asks for the link has no violation once sent', async ({
    page,
  }) => {
    await askForLink(page);

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page of the link has no violation', async ({ page }) => {
    await page.goto('/reset-password?token=any');
    await expect(change(page)).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page of the link has no violation with the errors of the fields', async ({
    page,
  }) => {
    await page.goto('/reset-password?token=any');
    await change(page).click();
    await expect(formAlert(page)).toBeFocused();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page of the link has no violation with a link of no use', async ({
    page,
  }) => {
    await page.goto('/reset-password?token=unknown');
    await fillNewPassword(page);
    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });
});
