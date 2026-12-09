import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  field,
  fieldError,
  formAlert,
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

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const nameField = (page: Page) => field(page, 'Nome');
const saveName = (page: Page) =>
  page.getByRole('button', { name: 'Salvar nome' }).filter({ visible: true });

/** Signs ana in and opens the page of Acme, with its name in the field. */
async function openAcme(page: Page) {
  await signIn(page, ANA);
  await page.goto(ACME_PATH);
  await expect(nameField(page)).toHaveValue('Acme');
}

test('CA-09: renames the organization', async ({ page }) => {
  await openAcme(page);
  expect(await violationsOf(page)).toEqual([]);

  await nameField(page).fill('Acme Brasil');
  await saveName(page).click();

  await expect(title(page)).toHaveText('Acme Brasil');
  await expect(visibleText(page, 'Nome da organização alterado')).toBeVisible();
  await expect(nameField(page)).toHaveValue('Acme Brasil');
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-10: refuses an empty name', async ({ page }) => {
  await openAcme(page);

  await nameField(page).fill('');
  await saveName(page).click();

  await expect(fieldError(page, 'Nome')).toHaveText(
    'Informe o nome da organização',
  );
  expect(await violationsOf(page)).toEqual([]);
  await page.reload();
  await expect(title(page)).toHaveText('Acme');
});

test('a name of spaces is refused by the server', async ({ page }) => {
  await openAcme(page);

  await nameField(page).fill('   ');
  await saveName(page).click();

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
  await saveName(page).click();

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
