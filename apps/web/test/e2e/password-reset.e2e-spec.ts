import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
  BIA,
  email,
  emailsTo,
  fieldError,
  fillLogin,
  fillSignUp,
  formAlert,
  header,
  main,
  readAuth,
  requestResetLink,
  requestsTo,
  resetAuth,
  resetLink,
  sessionCookie,
  setAccessTokenLifetime,
  setApiState,
  signIn,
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
async function askForLink(page: Page, account: string = ANA) {
  await page.goto('/forgot-password');
  await email(page).fill(account);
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

/** Sets `NEW_PASSWORD` through the link of the email: ends in the login. */
async function changePassword(page: Page) {
  await requestResetLink();
  await page.goto(await resetLink());
  await fillNewPassword(page);
  await expect(page).toHaveURL('/login?notice=password-reset');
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

  test('a new attempt with an invalid email hides the alert of the one sent', async ({
    page,
  }) => {
    await askForLink(page);

    await email(page).fill('x');
    await sendLink(page).click();

    await expect(fieldError(page, 'Email')).toHaveText(
      'Informe um email válido',
    );
    await expect(visibleText(page, SENT)).toHaveCount(0);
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

  test('says the same for an email with no account, and mails nothing', async ({
    page,
  }) => {
    await askForLink(page, 'ninguem@example.com');

    expect(await emailsTo('ninguem@example.com', 'password-reset')).toEqual([]);
  });

  test('checks the email, without a call to the API', async ({ page }) => {
    await page.goto('/forgot-password');

    await sendLink(page).click();

    await expect(formAlert(page)).toBeFocused();
    await expect(fieldError(page, 'Email')).toHaveText('Informe seu email');
    expect(await requestsTo('/api/v1/auth/password/forgot')).toHaveLength(0);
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

  test('the sign-up of an email that has an account leads to it', async ({
    page,
  }) => {
    await page.goto('/register');

    await fillSignUp(page, { account: ANA });

    await expect(
      formAlert(page).getByRole('link', { name: 'Esqueci a senha' }),
    ).toHaveAttribute('href', '/forgot-password');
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

  test('the old password stops working', async ({ page }) => {
    await changePassword(page);

    await fillLogin(page, ANA);

    await expect(formAlert(page)).toContainText('Email ou senha incorretos');
  });

  test('signs out this browser and, once its access token expires, the others', async ({
    page,
    context,
    browser,
  }) => {
    await setAccessTokenLifetime(2);
    const other = await browser.newContext();
    const otherPage = await other.newPage();
    await signIn(otherPage);
    await signIn(page);

    await changePassword(page);

    expect(await sessionCookie(context)).toBeUndefined();
    await expect(
      header(page).getByRole('link', { name: 'Entrar' }),
    ).toBeVisible();
    await otherPage.waitForTimeout(2_500);
    await otherPage.goto('/account');
    await expect(otherPage).toHaveURL('/login?next=%2Faccount');
    await other.close();
  });

  test('revokes the session of another account this browser had', async ({
    page,
  }) => {
    await signIn(page, BIA);

    await changePassword(page);

    expect((await readAuth()).families).toEqual([
      { email: BIA, revoked: true },
    ]);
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

  test('points at a short password when leaving the field', async ({
    page,
  }) => {
    await page.goto('/reset-password?token=any');

    await newPassword(page).fill('curta');
    await newPassword(page).press('Tab');

    await expect(fieldError(page, 'Senha nova')).toHaveText(
      'Use pelo menos 12 caracteres',
    );
  });

  test('a used link is of no use, and leads to another', async ({ page }) => {
    await changePassword(page);
    await page.goto(await resetLink());

    await fillNewPassword(page, 'outra-senha-789');

    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();
    await expect(
      main(page).getByRole('link', { name: 'Pedir outro link' }),
    ).toHaveAttribute('href', '/forgot-password');
  });

  test('a link with no token is of no use at once', async ({ page }) => {
    await page.goto('/reset-password');

    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();
    await expect(change(page)).toHaveCount(0);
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

test('the login ignores a notice it does not know', async ({ page }) => {
  for (const notice of ['__proto__', 'constructor', 'unknown']) {
    await page.goto(`/login?notice=${notice}`);

    await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);
  }
});
