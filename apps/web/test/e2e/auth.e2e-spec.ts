import { expect, test } from '@playwright/test';
import {
  ANA,
  email,
  fieldError,
  fillLogin,
  formAlert,
  header,
  password,
  readAuth,
  requestsTo,
  resetAuth,
  SESSION_COOKIE,
  sessionCookie,
  setApiState,
  signedOutView,
  signIn,
  signOut,
  submit,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const loginRequests = () => requestsTo('/api/v1/auth/login');

test('signs in with the right email and password', async ({
  page,
  context,
}) => {
  await page.goto('/login');

  await fillLogin(page, ANA);

  await expect(page).toHaveURL('/account');
  await expect(header(page)).toContainText(ANA);
  expect(await sessionCookie(context)).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    path: '/',
    domain: 'localhost',
  });
});

test('refuses a wrong password, keeping the email and not the password', async ({
  page,
}) => {
  await page.goto('/login');

  await fillLogin(page, ANA, 'senha-errada-000');

  await expect(formAlert(page)).toContainText('Email ou senha incorretos');
  await expect(formAlert(page)).toBeFocused();
  await expect(email(page)).toHaveValue(ANA);
  await expect(password(page)).toHaveValue('');
  await expect(page).toHaveURL('/login');
});

test('CA-09 signs out by the account menu', async ({ page, context }) => {
  await signIn(page);

  await signOut(page);

  // `/` goes on to the login, which comes back to it.
  await expect(page).toHaveURL('/login?next=%2F');
  await expect(signedOutView(page)).toBeVisible();
  expect(await sessionCookie(context)).toBeUndefined();
  expect((await readAuth()).sessions).toEqual([{ email: ANA, ended: true }]);

  await page.goto('/account');

  await expect(page).toHaveURL('/login?next=%2Faccount');
});

test('a tampered cookie is no session, and is dropped', async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: SESSION_COOKIE,
      value: 'tampered',
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    },
  ]);
  expect(await sessionCookie(context)).toBeDefined();

  await page.goto('/account');

  await expect(page).toHaveURL('/login?next=%2Faccount');
  expect(await sessionCookie(context)).toBeUndefined();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the form shows the same errors, from the server', async ({ page }) => {
    await page.goto('/login');

    await submit(page).click();

    await expect(fieldError(page, 'Email')).toHaveText('Informe seu email');
    await expect(fieldError(page, 'Senha')).toHaveText('Informe sua senha');
    await expect(
      formAlert(page).getByRole('link', { name: 'Email: Informe seu email' }),
    ).toBeVisible();
    expect(await loginRequests()).toHaveLength(0);
  });

  test('signs in, and comes back to the closed route', async ({
    page,
    context,
  }) => {
    await page.goto('/account?tab=1');
    await expect(page).toHaveURL('/login?next=%2Faccount%3Ftab%3D1');

    await fillLogin(page, ANA);

    await expect(page).toHaveURL('/account?tab=1');
    expect(await sessionCookie(context)).toBeDefined();
  });
});

test.describe('accessibility of the login page', () => {
  test('has no violation with the errors of the fields', async ({ page }) => {
    await page.goto('/login');
    await submit(page).click();
    await expect(formAlert(page)).toBeFocused();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('has no violation with the error of the form', async ({ page }) => {
    await page.goto('/login');
    await fillLogin(page, ANA, 'senha-errada-000');
    await expect(formAlert(page)).toContainText('Email ou senha incorretos');

    expect(await violationsOf(page)).toEqual([]);
  });
});
