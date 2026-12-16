import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  activeOrganization,
  ANA,
  addMember,
  createOrganization,
  field,
  main,
  openDangerDialog,
  readAuth,
  resetAuth,
  setApiState,
  setMemberRole,
  signIn,
  unverifyEmail,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const DANGER = `/organizations/${ACME}/danger`;
const DELETE = 'Excluir a organização';
const DIALOG = 'Excluir a Acme?';
const CONFIRMATION = 'Digite Acme para confirmar';

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const confirm = (dialog: Locator) =>
  dialog.getByRole('button', { name: 'Excluir', exact: true });

const acmeExists = async () =>
  (await readAuth()).memberships.some(
    ({ organizationId }) => organizationId === ACME,
  );

/** Signs ana in, opens the tab and the dialog of the deletion. */
async function askToDelete(page: Page) {
  await signIn(page, ANA);
  await page.goto(DANGER);
  return openDangerDialog(page, DELETE, DIALOG);
}

test('CA-29: deletes the organization once its name is typed', async ({
  page,
}) => {
  // Acme, the oldest, is the one the login chooses: the active one.
  await createOrganization('Beta', [{ email: ANA, role: 'member' }]);
  await signIn(page, ANA);
  await page.goto(DANGER);
  await expect(activeOrganization(page)).toHaveAccessibleName(
    'Organização ativa: Acme',
  );
  const dialog = await openDangerDialog(page, DELETE, DIALOG);
  await expect(dialog).toContainText(
    'As tarefas, os membros e os convites da Acme serão apagados para sempre. Não dá para desfazer.',
  );
  await expect(confirm(dialog)).toBeDisabled();
  expect(await violationsOf(page)).toEqual([]);

  await field(page, CONFIRMATION).fill('Acm');
  await expect(confirm(dialog)).toBeDisabled();

  await field(page, CONFIRMATION).fill('Acme');
  await expect(confirm(dialog)).toBeEnabled();
  await confirm(dialog).click();

  await expect(page).toHaveURL(/\/organizations\?/);
  expect(new URL(page.url()).pathname).toBe('/organizations');
  await expect(main(page).getByRole('status')).toHaveText('Acme foi excluída');
  await expect(activeOrganization(page)).toHaveAccessibleName(
    'Organização ativa: Beta',
  );
  await expect(main(page).getByRole('link', { name: 'Acme' })).toHaveCount(0);
  await expect(main(page).getByRole('link', { name: 'Beta' })).toBeVisible();
  expect(await acmeExists()).toBe(false);
  expect(await violationsOf(page)).toEqual([]);
});

test('the name in lower case does not enable "Excluir"', async ({ page }) => {
  const dialog = await askToDelete(page);

  await field(page, CONFIRMATION).fill('acme');

  await expect(confirm(dialog)).toBeDisabled();
});

test('cancelling in the dialog changes nothing, and forgets the name', async ({
  page,
}) => {
  const dialog = await askToDelete(page);
  await field(page, CONFIRMATION).fill('Acme');

  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();

  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(DANGER);
  expect(await acmeExists()).toBe(true);
  await openDangerDialog(page, DELETE, DIALOG);
  await expect(field(page, CONFIRMATION)).toHaveValue('');
});

test('deleting the only organization leaves no active one', async ({
  page,
}) => {
  const dialog = await askToDelete(page);
  await field(page, CONFIRMATION).fill('Acme');

  await confirm(dialog).click();

  await expect(main(page).getByRole('status')).toHaveText('Acme foi excluída');
  await expect(activeOrganization(page)).toHaveAccessibleName(
    'Organização ativa: Sem organização',
  );
});

test('when the role changed, goes to the tab General telling it', async ({
  page,
}) => {
  await addMember(ACME, 'duda@example.com', 'owner');
  const dialog = await askToDelete(page);
  await field(page, CONFIRMATION).fill('Acme');
  // Another owner makes ana an admin.
  await setMemberRole(ACME, ANA, 'admin');

  await confirm(dialog).click();

  await expect(
    main(page).getByRole('alert').filter({ visible: true }),
  ).toHaveText('Você não tem mais permissão para isso.');
  expect(new URL(page.url()).pathname).toBe(`/organizations/${ACME}`);
  expect(await acmeExists()).toBe(true);
});

test('without a verified email, the dialog links to the account', async ({
  page,
}) => {
  await unverifyEmail(ANA);
  const dialog = await askToDelete(page);
  await field(page, CONFIRMATION).fill('Acme');

  await confirm(dialog).click();

  const alert = dialog.getByRole('alert');
  await expect(alert).toContainText('Não foi possível excluir a organização');
  await expect(alert).toContainText(
    'Confirme seu email para mudar a organização.',
  );
  await expect(
    alert.getByRole('link', { name: 'Ir para a conta' }),
  ).toHaveAttribute('href', '/account');
  await expect(dialog).toBeVisible();
  expect(await acmeExists()).toBe(true);
  expect(await violationsOf(page)).toEqual([]);
});

test('with the API down, the dialog shows the error and stays open', async ({
  page,
}) => {
  const dialog = await askToDelete(page);
  await field(page, CONFIRMATION).fill('Acme');
  await setApiState('offline');

  await confirm(dialog).click();

  await expect(dialog.getByRole('alert')).toContainText(
    'Algo deu errado. Tente de novo.',
  );
  await expect(dialog).toBeVisible();
  await setApiState('ok');
  expect(await acmeExists()).toBe(true);
});
