import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
  fillLogin,
  header,
  readAuth,
  requestsTo,
  resetAuth,
  revokeFamilies,
  sessionCookie,
  setAccessTokenLifetime,
  setApiState,
  signIn,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const THIRTY_DAYS = 30 * 24 * 60 * 60;

const exchanges = () => requestsTo('/api/v1/auth/refresh');

/**
 * Signs in, with `signIn`, and waits for the access token to expire. The
 * tokens of the renewals that follow last the usual 15 minutes.
 */
async function signInAndExpire(page: Page, signInWith = () => signIn(page)) {
  // Due at half of its life: the sign-in has 2 s to end before that.
  await setAccessTokenLifetime(4);
  await signInWith();
  await setAccessTokenLifetime(900);
  await page.waitForTimeout(4_200);
}

test('the cookie lasts the 30 days of the refresh token', async ({
  page,
  context,
}) => {
  await signIn(page);

  const cookie = await sessionCookie(context);
  const now = Date.now() / 1000;
  expect(cookie?.expires).toBeGreaterThan(now + THIRTY_DAYS - 60);
  expect(cookie?.expires).toBeLessThan(now + THIRTY_DAYS + 60);
});

test('opening a page with an expired access token renews it, unnoticed', async ({
  page,
  context,
}) => {
  await signInAndExpire(page);
  const before = await sessionCookie(context);

  await page.goto('/account');

  await expect(page).toHaveURL('/account');
  await expect(header(page)).toContainText(ANA);
  await expect(page.getByRole('main').getByText(ANA)).toBeVisible();
  expect(await exchanges()).toHaveLength(1);
  const after = await sessionCookie(context);
  expect(after?.value).not.toBe(before?.value);
  // The 30 days start again at each renewal.
  expect(after?.expires).toBeGreaterThan(before?.expires ?? 0);
});

test('a form sent with an expired access token renews it in the action itself', async ({
  page,
  context,
}) => {
  await signInAndExpire(page);

  await header(page).getByRole('button', { name: 'Sair' }).click();

  await expect(page).toHaveURL('/');
  expect(await sessionCookie(context)).toBeUndefined();
  expect(await exchanges()).toHaveLength(1);
  // The API only signs out who has an access token it still takes.
  expect((await readAuth()).families).toEqual([{ email: ANA, revoked: true }]);
});

test('tabs that renew at the same time make one exchange, and keep the session', async ({
  page,
  context,
}) => {
  const otherTab = await context.newPage();
  await signInAndExpire(page, async () => {
    await signIn(page);
    await otherTab.goto('/account');
  });

  await Promise.all([page.reload(), otherTab.reload()]);

  for (const tab of [page, otherTab]) {
    await expect(tab).toHaveURL('/account');
    await expect(header(tab)).toContainText(ANA);
  }
  expect(await exchanges()).toHaveLength(1);
  expect((await readAuth()).families).toEqual([{ email: ANA, revoked: false }]);
});

test('requests that renew at the same time receive the same session', async ({
  page,
  context,
}) => {
  await signInAndExpire(page);

  // Each with the cookie of before, as the tabs and the prefetches of a
  // browser, and none following its redirect.
  const responses = await Promise.all(
    Array.from({ length: 5 }, () =>
      context.request.get('/session/refresh?next=%2Faccount', {
        maxRedirects: 0,
      }),
    ),
  );

  for (const response of responses) {
    expect(response.status()).toBe(307);
    expect(response.headers().location).toBe('/account');
  }
  expect(await exchanges()).toHaveLength(1);
  expect((await readAuth()).families).toEqual([{ email: ANA, revoked: false }]);
});

test('a public page renews an expired access token from its header', async ({
  page,
}) => {
  await signInAndExpire(page);

  await page.goto('/');

  await expect(header(page)).toContainText(ANA);
  await expect(page).toHaveURL('/');
  expect(await exchanges()).toHaveLength(1);
});

test('the prefetches of a page do not take the session down', async ({
  page,
}) => {
  await signInAndExpire(page);

  // The header links to the account, a closed page.
  await page.goto('/');
  await expect(header(page).getByRole('link', { name: 'Conta' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect((await readAuth()).families).toEqual([{ email: ANA, revoked: false }]);

  await header(page).getByRole('link', { name: 'Conta' }).click();

  await expect(page).toHaveURL('/account');
  await expect(page.getByRole('main').getByText(ANA)).toBeVisible();
  expect(await exchanges()).toHaveLength(1);
  expect((await readAuth()).families).toEqual([{ email: ANA, revoked: false }]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a closed page still renews an expired access token', async ({
    page,
  }) => {
    // Not `signIn()`: without JavaScript, what is streamed stays hidden.
    await signInAndExpire(page, async () => {
      await page.goto('/login');
      await fillLogin(page, ANA);
      await expect(page).toHaveURL('/account');
    });

    await page.goto('/account');

    await expect.poll(exchanges).toHaveLength(1);
    await expect(page).toHaveURL('/account');
    expect((await readAuth()).families).toEqual([
      { email: ANA, revoked: false },
    ]);
  });
});

test('a refused refresh token ends the session', async ({ page, context }) => {
  await signInAndExpire(page);
  // As a password reset on another device does.
  await revokeFamilies();

  await page.goto('/account');

  await expect(page).toHaveURL('/login?next=%2Faccount');
  expect(await sessionCookie(context)).toBeUndefined();
});

test('with the API down, the renewal keeps the session to try again', async ({
  page,
  context,
}) => {
  await signInAndExpire(page);
  await setApiState('offline');

  const response = await context.request.get(
    '/session/refresh?next=%2Faccount',
  );

  expect(response.status()).toBe(503);
  expect(await sessionCookie(context)).toBeDefined();

  await setApiState('ok');
  await page.goto('/account');

  await expect(page).toHaveURL('/account');
  await expect(header(page)).toContainText(ANA);
});

test('the renewal does not lead to another site', async ({ page }) => {
  await signIn(page);

  await page.goto('/session/refresh?next=https://evil.example.com');

  await expect(page).toHaveURL('/account');
  // The tokens of the login are of a moment ago: nothing to renew.
  expect(await exchanges()).toHaveLength(0);
});

test('the renewal without a session goes to the login', async ({ page }) => {
  await page.goto('/session/refresh?next=%2Faccount');

  await expect(page).toHaveURL('/login?next=%2Faccount');
});
