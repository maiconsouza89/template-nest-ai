import { type BrowserContext, expect, test } from '@playwright/test';
import {
  activeOrganization,
  ANA,
  createOrganization,
  ORGANIZATION_COOKIE,
  requestsTo,
  resetAuth,
  SESSION_COOKIE,
  setApiState,
  sidebar,
  signIn,
  signInWithForm,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

/** The cookies of `context`, by name, without their values. */
async function cookiesOf(context: BrowserContext) {
  const cookies = await context.cookies();
  return cookies
    .map((cookie) => ({ ...cookie, value: undefined }))
    .toSorted((a, b) => (a.name < b.name ? -1 : 1));
}

test('CA-06 (008-performance-dos-testes): the shortcut signs in without the form, with the cookies the form leaves', async ({
  page,
  context,
  browser,
}) => {
  await signIn(page);
  await page.goto('/account');

  await expect(sidebar(page)).toContainText(ANA);
  expect(await requestsTo('/api/v1/auth/login')).toEqual([]);

  const form = await browser.newContext();
  await signInWithForm(await form.newPage());

  const byShortcut = await cookiesOf(context);
  const byForm = await cookiesOf(form);
  expect(byForm.map(({ name }) => name)).toEqual([
    ORGANIZATION_COOKIE,
    SESSION_COOKIE,
  ]);
  expect(byShortcut).toEqual(
    byForm.map((cookie) => ({
      ...cookie,
      // Within 50 s: one sign-in comes right after the other.
      expires: expect.closeTo(cookie.expires, -2),
    })),
  );
  await form.close();
});

test('CA-07 (008-performance-dos-testes): the shortcut has the oldest of several organizations active', async ({
  page,
}) => {
  await createOrganization('Globex', [{ email: ANA, role: 'member' }]);

  await signIn(page);
  await page.goto('/tasks');

  await expect(activeOrganization(page)).toHaveAccessibleName(
    'Organização ativa: Acme',
  );
  await expect(
    page.getByRole('dialog', { name: 'Escolha a organização' }),
  ).toHaveCount(0);
});
