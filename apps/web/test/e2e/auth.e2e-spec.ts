import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { FAKE_ACCOUNTS } from '../fake-api';
import {
  ANA,
  BIA,
  email,
  fieldError,
  fieldHref,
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
  signInWithForm,
  signOut,
  submit,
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

test('shows the account, with what the API says about it', async ({ page }) => {
  await signInWithForm(page);

  const main = page.getByRole('main');
  await expect(main.locator('[data-slot="person-email"]')).toHaveText(ANA);
  await expect(main.getByText('Usuário', { exact: true })).toHaveCount(0);
  await expect(main.getByText('Conta criada em 01/12/2026')).toBeVisible();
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

test('points at an invalid field, without the bubbles of the browser nor a call to the API', async ({
  page,
}) => {
  await page.goto('/login');
  await password(page).fill(FAKE_ACCOUNTS[ANA]);

  await submit(page).click();

  await expect(fieldError(page, 'Email')).toHaveText('Informe seu email');
  await expect(email(page)).toHaveAttribute('aria-invalid', 'true');
  const link = formAlert(page).getByRole('link', {
    name: 'Email: Informe seu email',
  });
  await expect(link).toHaveAttribute('href', await fieldHref(page, 'Email'));
  await expect(formAlert(page)).toBeFocused();
  // What turns the bubbles off: the browser does not validate on submit.
  await expect(page.locator('form[novalidate]')).toHaveCount(1);
  expect(await loginRequests()).toHaveLength(0);
});

test('shows the message of a field when leaving it, not while typing', async ({
  page,
}) => {
  await page.goto('/login');

  await email(page).pressSequentially('ana@');

  await expect(fieldError(page, 'Email')).toHaveCount(0);

  await email(page).press('Tab');

  await expect(fieldError(page, 'Email')).toHaveText('Informe um email válido');
  // Only the field: the alert lists the fields after an attempt to submit.
  await expect(formAlert(page)).toHaveCount(0);
});

test('a closed route goes to the login and comes back afterwards', async ({
  page,
}) => {
  await page.goto('/account');

  await expect(page).toHaveURL('/login?next=%2Faccount');

  await fillLogin(page, ANA);

  await expect(page).toHaveURL('/account');
});

test('the login does not lead to another site', async ({ page }) => {
  await page.goto('/login?next=//evil.example.com');

  await fillLogin(page, ANA);

  await expect(page).toHaveURL('/account');
});

test('who is signed in does not see the login', async ({ page }) => {
  await signIn(page);

  await page.goto('/login');

  await expect(page).toHaveURL('/account');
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

test('signs out even with the API down', async ({ page, context }) => {
  await signIn(page);
  await setApiState('offline');

  await signOut(page);

  await expect(page).toHaveURL('/login?next=%2F');
  expect(await sessionCookie(context)).toBeUndefined();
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

test('a wrong password over another session leaves it as it was', async ({
  page,
  context,
}) => {
  await page.goto('/login');
  const otherTab = await context.newPage();
  await signIn(otherTab, ANA);

  await fillLogin(page, BIA, 'senha-errada-000');

  await expect(formAlert(page)).toContainText('Email ou senha incorretos');
  expect((await readAuth()).sessions).toEqual([{ email: ANA, ended: false }]);
});

test('a session the API refuses shows the login, not an endless redirect', async ({
  page,
  context,
}) => {
  await signIn(page);
  // The API forgets the session: the cookie still holds its token.
  await resetAuth();

  await page.goto('/account');

  await expect(page).toHaveURL('/login?next=%2Faccount');
  expect(await sessionCookie(context)).toBeUndefined();
  await fillLogin(page, ANA);
  await expect(page).toHaveURL('/account');
  await expect(header(page)).toContainText(ANA);
});

test('signing in over another session ends it', async ({ page, context }) => {
  // The form of a tab opened before the session existed: with a session,
  // the proxy takes a navigation to /login away to /account.
  await page.goto('/login');
  const otherTab = await context.newPage();
  await signIn(otherTab, ANA);

  await fillLogin(page, BIA);

  await expect(page).toHaveURL('/account');
  await expect(header(page)).toContainText(BIA);
  expect((await readAuth()).sessions).toEqual([
    { email: ANA, ended: true },
    { email: BIA, ended: false },
  ]);
});

test('the IP of the user reaches the API', async ({ page }) => {
  // What the proxy in front of the web sends.
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': '203.0.113.7' });

  await signInWithForm(page);

  const [login] = await loginRequests();
  expect(login.headers['x-forwarded-for']).toBe('203.0.113.7');
  const [me] = await requestsTo('/api/v1/users/me');
  expect(me.headers['x-forwarded-for']).toBe('203.0.113.7');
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
  test('has no violation', async ({ page }) => {
    await page.goto('/login');

    const { violations } = await new AxeBuilder({ page }).analyze();

    expect(violations).toEqual([]);
  });

  test('has no violation with the errors of the fields', async ({ page }) => {
    await page.goto('/login');
    await submit(page).click();
    await expect(formAlert(page)).toBeFocused();

    const { violations } = await new AxeBuilder({ page }).analyze();

    expect(violations).toEqual([]);
  });

  test('has no violation with the error of the form', async ({ page }) => {
    await page.goto('/login');
    await fillLogin(page, ANA, 'senha-errada-000');
    await expect(formAlert(page)).toContainText('Email ou senha incorretos');

    const { violations } = await new AxeBuilder({ page }).analyze();

    expect(violations).toEqual([]);
  });
});
