import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  field,
  fieldError,
  fillLogin,
  formAlert,
  limitNextOrganizationCreation,
  main,
  readAuth,
  resetAuth,
  setApiState,
  signIn,
  signUp,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const NEW_PATH = '/organizations/new';

const nameField = (page: Page) => field(page, 'Nome');
const create = (page: Page) =>
  main(page)
    .getByRole('button', { name: 'Criar', exact: true })
    .filter({ visible: true });

/** The ids of the organizations other than Acme. */
const createdOrganizations = async () =>
  (await readAuth()).memberships.filter(
    (member) => member.organizationId !== FAKE_ORGANIZATION.id,
  );

/** Opens the page of the form, the name filled with `name`, and sends it. */
async function createNamed(page: Page, name: string) {
  await page.goto(NEW_PATH);
  await nameField(page).fill(name);
  await create(page).click();
}

test('CA-06: links to the creation from the empty list', async ({ page }) => {
  // The plain sign-up of the fake API makes no organization.
  await signUp(page);

  await page.goto('/organizations');

  await expect(main(page)).toContainText(
    'Você não participa de nenhuma organização',
  );
  const link = main(page).getByRole('link', { name: 'Criar organização' });
  await expect(link).toHaveAttribute('href', NEW_PATH);

  await link.click();

  await expect(page).toHaveURL(NEW_PATH);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Criar organização' }),
  ).toBeVisible();
});

test('CA-07: creates an organization', async ({ page }) => {
  await signIn(page);
  await page.goto(NEW_PATH);
  await expect(nameField(page)).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);

  await nameField(page).fill('Globex');
  await create(page).click();

  await expect(page).toHaveURL(/\/organizations\/[0-9a-f-]{36}\?/);
  const [created] = await createdOrganizations();
  expect(created).toMatchObject({ email: ANA, role: 'owner' });
  expect(new URL(page.url()).pathname).toBe(
    `/organizations/${created.organizationId}`,
  );
  await expect(page.getByRole('status')).toHaveText(
    'Organização Globex criada',
  );
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Globex');
});

test('CA-08: refuses a name of spaces', async ({ page }) => {
  await signIn(page);

  await createNamed(page, '   ');

  await expect(fieldError(page, 'Nome')).toHaveText(
    'Informe o nome da organização',
  );
  await expect(page).toHaveURL(NEW_PATH);
  expect(await violationsOf(page)).toEqual([]);
  expect(await createdOrganizations()).toEqual([]);
});

test('CA-09: asks for a verified email', async ({ page }) => {
  // carla signs up with her email not verified.
  await signUp(page);

  await createNamed(page, 'Globex');

  await expect(formAlert(page)).toContainText(
    'Confirme seu email para criar uma organização.',
  );
  await expect(
    formAlert(page).getByRole('link', { name: 'Ir para a conta' }),
  ).toHaveAttribute('href', '/account');
  await expect(page).toHaveURL(NEW_PATH);
  expect(await violationsOf(page)).toEqual([]);
  expect(await createdOrganizations()).toEqual([]);
});

test('CA-10: tells the limit of creations', async ({ page }) => {
  await signIn(page);
  await limitNextOrganizationCreation();

  await createNamed(page, 'Globex');

  await expect(formAlert(page)).toContainText(
    'Muitas tentativas. Aguarde um minuto e tente de novo.',
  );
  await expect(page).toHaveURL(NEW_PATH);
  expect(await createdOrganizations()).toEqual([]);
});

test('"Cancelar" goes back to the organizations, creating nothing', async ({
  page,
}) => {
  await signIn(page);
  await page.goto(NEW_PATH);
  await nameField(page).fill('Globex');

  await main(page).getByRole('link', { name: 'Cancelar' }).click();

  await expect(page).toHaveURL('/organizations');
  expect(await createdOrganizations()).toEqual([]);
});

test('without a session, goes to the login and back', async ({ page }) => {
  await page.goto(NEW_PATH);

  await expect(page).toHaveURL('/login?next=%2Forganizations%2Fnew');

  await fillLogin(page, ANA);

  await expect(page).toHaveURL(NEW_PATH);
  await expect(nameField(page)).toBeVisible();
});
