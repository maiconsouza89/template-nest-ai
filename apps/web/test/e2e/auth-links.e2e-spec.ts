import { expect, type Locator, test } from '@playwright/test';
import {
  email,
  main,
  password,
  resetAuth,
  setApiState,
  signUp,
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

/** Whether `later` comes after `earlier` in the order of the document. */
async function comesAfter(later: Locator, earlier: Locator) {
  const before = await earlier.elementHandle();
  return later.evaluate(
    (element, other) =>
      other !== null &&
      (other.compareDocumentPosition(element) &
        Node.DOCUMENT_POSITION_FOLLOWING) !==
        0,
    before,
  );
}

test('CA-22 the login and the sign-up lead to each other', async ({ page }) => {
  await page.goto('/login');

  // (007-layout-moderno) At the top of the page, over the form.
  await page
    .getByRole('banner')
    .getByRole('link', { name: 'Criar conta' })
    .click();

  await expect(page).toHaveURL('/register');
  const signIn = page.getByRole('banner').getByRole('link', { name: 'Entrar' });
  await expect(signIn).toHaveAttribute('href', '/login');

  await signIn.click();

  await expect(page).toHaveURL('/login');
});

test('"Esqueci a senha" comes between the email and the password, and the pages have no violations', async ({
  page,
}) => {
  await page.goto('/login');

  // (007-layout-moderno) On the line of the label of the password, before
  // its field: no longer after the button.
  const forgot = main(page).getByRole('link', { name: 'Esqueci a senha' });
  expect(await comesAfter(forgot, email(page))).toBe(true);
  expect(await comesAfter(password(page), forgot)).toBe(true);
  expect(await violationsOf(page)).toEqual([]);

  await page.goto('/register');

  expect(await violationsOf(page)).toEqual([]);
});

test('the button that asks for another link comes after the alert of a link of no use', async ({
  page,
}) => {
  await signUp(page);
  await page.goto('/verify-email?token=unknown');
  await main(page).getByRole('button', { name: 'Confirmar email' }).click();

  const alert = main(page)
    .getByRole('alert')
    .filter({ hasText: 'Este link não vale mais' });
  const resend = main(page).getByRole('button', { name: 'Reenviar' });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole('button', { name: 'Reenviar' })).toHaveCount(0);
  expect(await comesAfter(resend, alert)).toBe(true);
  expect(await violationsOf(page)).toEqual([]);

  await resend.click();

  await expect(
    visibleText(page, 'Enviamos um novo link para o seu email.'),
  ).toBeVisible();
});
