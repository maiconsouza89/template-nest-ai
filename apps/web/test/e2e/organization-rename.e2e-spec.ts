import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  field,
  fieldError,
  fillLogin,
  formAlert,
  header,
  resetAuth,
  setApiState,
  signIn,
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

const ACME_PATH = `/organizations/${FAKE_ORGANIZATION.id}`;
const SAVED = 'Organização salva';

const title = (page: Page) =>
  page.getByRole('main').getByRole('heading', { level: 1 });
const nameField = (page: Page) => field(page, 'Nome');
const save = (page: Page) =>
  page.getByRole('button', { name: 'Salvar' }).filter({ visible: true });
const switcher = (page: Page) =>
  header(page).getByRole('button', { name: /^Organização ativa: / });

/** Signs ana in and opens the tab General of Acme, with its name in the field. */
async function openAcme(page: Page) {
  await signIn(page, ANA);
  await page.goto(ACME_PATH);
  await expect(nameField(page)).toHaveValue('Acme');
}

test('CA-13: renames in the tab General', async ({ page }) => {
  await openAcme(page);
  await expect(switcher(page)).toHaveAccessibleName('Organização ativa: Acme');

  await nameField(page).fill('Acme Brasil');
  await save(page).click();

  await expect(visibleText(page, SAVED)).toBeVisible();
  await expect(page).toHaveURL(`${ACME_PATH}?notice=organization-saved`);
  await expect(title(page)).toHaveText('Acme Brasil');
  await expect(switcher(page)).toHaveAccessibleName(
    'Organização ativa: Acme Brasil',
  );
  await expect(nameField(page)).toHaveValue('Acme Brasil');
  await expect(save(page)).toBeDisabled();
});

test('Save waits for a change of the name', async ({ page }) => {
  await openAcme(page);
  await expect(save(page)).toBeDisabled();

  await nameField(page).fill('Acme Brasil');
  await expect(save(page)).toBeEnabled();

  await nameField(page).fill('Acme');
  await expect(save(page)).toBeDisabled();
});

test('CA-10: refuses an empty name', async ({ page }) => {
  await openAcme(page);

  await nameField(page).fill('');
  await save(page).click();

  await expect(fieldError(page, 'Nome')).toHaveText(
    'Informe o nome da organização',
  );
  await page.reload();
  await expect(title(page)).toHaveText('Acme');
});

test('a name of spaces is refused by the server', async ({ page }) => {
  await openAcme(page);

  await nameField(page).fill('   ');
  await save(page).click();

  await expect(fieldError(page, 'Nome')).toHaveText(
    'Informe o nome da organização',
  );
  await page.reload();
  await expect(title(page)).toHaveText('Acme');
});

test('CA-27: asks for a verified email', async ({ page }) => {
  await openAcme(page);
  await unverifyEmail(ANA);

  await nameField(page).fill('Acme Brasil');
  await save(page).click();

  await expect(formAlert(page)).toContainText(
    'Confirme seu email para mudar a organização.',
  );
  await expect(
    formAlert(page).getByRole('link', { name: 'Ir para a conta' }),
  ).toHaveAttribute('href', '/account');
  expect(await violationsOf(page)).toEqual([]);
  await page.reload();
  await expect(title(page)).toHaveText('Acme');
});

for (const { width, height } of [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]) {
  test(`the tab General is accessible at ${width}px`, async ({ page }) => {
    await openAcme(page);
    // After the sign-in, which looks for the account in the sidebar.
    await page.setViewportSize({ width, height });
    expect(await violationsOf(page)).toEqual([]);

    await nameField(page).fill('Acme Brasil');
    await save(page).click();
    await expect(visibleText(page, SAVED)).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);

    await nameField(page).fill('   ');
    await save(page).click();
    await expect(fieldError(page, 'Nome')).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('renames, and tells it was saved', async ({ page }) => {
    // Not `signIn()`: it waits on what needs JavaScript.
    await page.goto('/login');
    await fillLogin(page, ANA);
    await expect(page).toHaveURL('/account');
    await page.goto(ACME_PATH);

    // Enabled: without JavaScript nothing would enable it.
    await expect(save(page)).toBeEnabled();
    await nameField(page).fill('Acme Brasil');
    await save(page).click();

    await expect(page).toHaveURL(`${ACME_PATH}?notice=organization-saved`);
    await expect(visibleText(page, SAVED)).toBeVisible();
    await expect(title(page)).toHaveText('Acme Brasil');
  });
});
