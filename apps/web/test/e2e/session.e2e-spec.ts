import { expect, test } from '@playwright/test';
import { FAKE_SESSION_MAX_AGE } from '../fake-api';
import {
  ANA,
  endSessions,
  fillLogin,
  header,
  readAuth,
  requestsTo,
  resetAuth,
  sessionCookie,
  setApiState,
  signedOutView,
  signInWithForm,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

test('the cookie lasts as long as the session in the API at most', async ({
  page,
  context,
}) => {
  await signInWithForm(page);

  const cookie = await sessionCookie(context);
  const now = Date.now() / 1000;
  expect(cookie?.expires).toBeGreaterThan(now + FAKE_SESSION_MAX_AGE - 60);
  expect(cookie?.expires).toBeLessThan(now + FAKE_SESSION_MAX_AGE + 60);
});

test('the server of the web sends the session to the API as its cookie, and no header of the browser', async ({
  page,
  context,
}) => {
  await signInWithForm(page);
  const cookie = await sessionCookie(context);

  await page.goto('/account');

  const [request] = (await requestsTo('/api/v1/users/me')).slice(-1);
  expect(request.headers.cookie).toBe(`__Host-sid=${cookie?.value}`);
  expect(request.headers).not.toHaveProperty('origin');
  expect(request.headers).not.toHaveProperty('sec-fetch-site');
  expect(request.headers).not.toHaveProperty('authorization');
});

test('the cookie never changes while the session goes on', async ({
  page,
  context,
}) => {
  await signInWithForm(page);
  const before = await sessionCookie(context);

  await page.goto('/account');
  await page.goto('/');
  await page.goto('/account');

  expect(await sessionCookie(context)).toEqual(before);
});

test('a session the API ended sends a closed page to the login, and drops the cookie', async ({
  page,
  context,
}) => {
  await signInWithForm(page);
  // As a password reset on another device does.
  await endSessions();

  await page.goto('/account');

  await expect(page).toHaveURL('/login?next=%2Faccount');
  expect(await sessionCookie(context)).toBeUndefined();
  await fillLogin(page, ANA);
  await expect(page).toHaveURL('/account');
});

test('the home sends a session the API ended to the login', async ({
  page,
}) => {
  await signInWithForm(page);
  await endSessions();

  await page.goto('/');

  await expect(page).toHaveURL('/login?next=%2F');
  await expect(signedOutView(page)).toBeVisible();
});

test('the login of a session the API ended comes back to its next', async ({
  page,
  context,
}) => {
  await signInWithForm(page);
  await endSessions();

  await page.goto('/login?next=%2Fhealth');

  // The proxy sends a cookie to the next, which, being public, shows; a
  // closed one would have dropped the cookie and come back to the login.
  await expect(page).toHaveURL('/health');
  await page.goto('/login?next=%2Faccount');
  await expect(page).toHaveURL('/login?next=%2Faccount');
  expect(await sessionCookie(context)).toBeUndefined();
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a closed page drops a session the API ended', async ({
    page,
    context,
  }) => {
    // Not `signInWithForm()`: without JavaScript, what is streamed stays hidden.
    await page.goto('/login');
    await fillLogin(page, ANA);
    await expect(page).toHaveURL('/account');
    await endSessions();

    await page.goto('/account');

    await expect(page).toHaveURL('/login?next=%2Faccount');
    expect(await sessionCookie(context)).toBeUndefined();
  });
});

test('/session/end keeps a session the API still takes: a link of another site signs nobody out', async ({
  page,
  context,
}) => {
  await signInWithForm(page);

  await page.goto('/session/end?next=%2Faccount');

  await expect(page).toHaveURL('/account');
  await expect(header(page)).toContainText(ANA);
  expect(await sessionCookie(context)).toBeDefined();
  expect((await readAuth()).sessions).toEqual([{ email: ANA, ended: false }]);
});

test('with the API down, /session/end keeps the cookie to try again', async ({
  page,
  context,
}) => {
  await signInWithForm(page);
  await setApiState('offline');

  const response = await context.request.get('/session/end?next=%2Faccount');

  expect(response.status()).toBe(503);
  expect(await sessionCookie(context)).toBeDefined();
});

test('/session/end does not lead to another site', async ({ page }) => {
  await signInWithForm(page);

  await page.goto('/session/end?next=https://evil.example.com');

  await expect(page).toHaveURL('/account');
});

test('/session/end without a session goes to the login', async ({ page }) => {
  await page.goto('/session/end?next=%2Faccount');

  await expect(page).toHaveURL('/login?next=%2Faccount');
});
