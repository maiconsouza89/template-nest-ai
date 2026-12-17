import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  CARLA,
  CARLA_PASSWORD,
  createOrganization,
  dangerCard,
  emailsTo,
  fieldError,
  hasAccount,
  openDangerDialog,
  readAuth,
  requestsTo,
  resetAuth,
  sessionCookie,
  setApiState,
  signIn,
  signInWithoutJavaScript,
  signUpWithoutOrganization,
  storeTheme,
  violationsOf,
  violationsOnHover,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const ACME = FAKE_ORGANIZATION.id;
const DANGER = '/account/danger';
const ANA_PASSWORD = 'senha-da-ana-123';
const TITLE = 'Excluir conta';
const DIALOG = 'Excluir a sua conta?';
const SOLE_OWNER =
  'Você é o único proprietário destas organizações. Transfira a propriedade ou exclua cada uma antes de excluir a sua conta.';
const TO_DELETE =
  'Estas organizações, em que você é o único membro, serão excluídas junto, com as tarefas delas:';
const DELETED = 'Sua conta foi excluída';
const NO_SCRIPT = 'Para gerenciar a conta, ligue o JavaScript do navegador.';
// The widest name of an organization: 100 characters.
const LONG_NAME =
  `Associação Brasileira de Consultoria ${'Internacional '.repeat(6)}`
    .slice(0, 100)
    .padEnd(100, 'a');

const card = (page: Page) => dangerCard(page, TITLE);
const deleteButton = (page: Page) =>
  card(page).getByRole('button', { name: TITLE });
const confirmButton = (dialog: Locator) =>
  dialog.getByRole('button', { name: TITLE });

/** Signs `account` in, as ana by default, and opens the tab Danger zone. */
async function openDanger(page: Page, account = ANA) {
  await signIn(page, account);
  await page.goto(DANGER);
  await expect(card(page)).toBeVisible();
}

/** Opens the dialog of the deletion of the account. */
const openDeleteDialog = (page: Page) => openDangerDialog(page, TITLE, DIALOG);

/** Types `password` in the dialog and confirms it. */
async function confirmWith(dialog: Locator, password: string) {
  await dialog.getByLabel('Senha', { exact: true }).fill(password);
  await confirmButton(dialog).click();
}

/** The calls of the deletion the fake API received. */
const deletions = async () =>
  (await requestsTo('/api/v1/users/me')).filter(
    ({ method }) => method === 'DELETE',
  );

/** How much the page is wider than the window: none, when it fits. */
const overflowOf = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('CA-36 (005-conta-redesign): the Danger zone blocked', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');

  await openDanger(page);

  await expect(card(page)).toContainText(SOLE_OWNER);
  await expect(card(page).getByRole('link', { name: 'Acme' })).toHaveAttribute(
    'href',
    `/organizations/${ACME}/danger`,
  );
  await expect(deleteButton(page)).toBeDisabled();
});

test('CA-37 (005-conta-redesign): deletes the account through the web', async ({
  page,
  context,
}) => {
  const solo = await createOrganization('Solo', [
    { email: ANA, role: 'owner' },
  ]);
  await openDanger(page);

  const dialog = await openDeleteDialog(page);
  await expect(dialog).toContainText(TO_DELETE);
  await expect(dialog.getByRole('listitem')).toContainText(['Solo']);
  await confirmWith(dialog, ANA_PASSWORD);

  await expect(page).toHaveURL('/login?notice=account-deleted');
  await expect(visibleText(page, DELETED)).toBeVisible();
  expect(await sessionCookie(context)).toBeUndefined();
  expect(await hasAccount(ANA)).toBe(false);
  expect(
    (await readAuth()).memberships.filter(
      ({ organizationId }) => organizationId === solo,
    ),
  ).toEqual([]);
  await page.goto('/account');
  await expect(page).toHaveURL(/\/login/);
});

test('CA-38 (005-conta-redesign): the wrong password in the dialog of the deletion', async ({
  page,
}) => {
  await openDanger(page);

  const dialog = await openDeleteDialog(page);
  await confirmWith(dialog, 'nao-e-a-senha-da-ana');

  await expect(fieldError(page, 'Senha')).toHaveText('Senha incorreta');
  await expect(dialog).toBeVisible();
  expect(await hasAccount(ANA)).toBe(true);
  await page.reload();
  await expect(page).toHaveURL(DANGER);
  await expect(card(page)).toBeVisible();
});

test.describe('the dialog of the deletion', () => {
  test('an account of no organization sees no list', async ({ page }) => {
    await signUpWithoutOrganization(page);
    await page.goto(DANGER);

    const dialog = await openDeleteDialog(page);

    await expect(dialog.getByLabel('Senha', { exact: true })).toBeVisible();
    await expect(dialog).not.toContainText(TO_DELETE);
    await expect(dialog.getByRole('list')).toHaveCount(0);
    await confirmWith(dialog, CARLA_PASSWORD);
    await expect(page).toHaveURL('/login?notice=account-deleted');
    expect(await hasAccount(CARLA)).toBe(false);
  });

  test('the empty password asks for it and does not call the API', async ({
    page,
  }) => {
    await openDanger(page);

    const dialog = await openDeleteDialog(page);
    await confirmButton(dialog).click();

    await expect(fieldError(page, 'Senha')).toHaveText('Informe sua senha');
    await expect(dialog).toBeVisible();
    expect(await deletions()).toEqual([]);
  });

  test('an organization that blocks since the page opened shows in it', async ({
    page,
  }) => {
    const solo = await createOrganization('Solo', [
      { email: ANA, role: 'owner' },
    ]);
    await openDanger(page);
    const dialog = await openDeleteDialog(page);

    await addMember(solo, BIA, 'member');
    await confirmWith(dialog, ANA_PASSWORD);

    await expect(dialog).toContainText(SOLE_OWNER);
    await expect(dialog.getByRole('link', { name: 'Solo' })).toHaveAttribute(
      'href',
      `/organizations/${solo}/danger`,
    );
    await expect(dialog.getByLabel('Senha', { exact: true })).toBeVisible();
    await expect(confirmButton(dialog)).toBeDisabled();
    expect(await hasAccount(ANA)).toBe(true);
  });

  test('another refusal of the API stays in it', async ({ page }) => {
    await openDanger(page);
    const dialog = await openDeleteDialog(page);

    await setApiState('offline');
    await confirmWith(dialog, ANA_PASSWORD);

    await expect(dialog).toContainText('Não foi possível excluir a conta');
    await expect(dialog).toBeVisible();
  });

  test('opens again without the refusal nor the password', async ({ page }) => {
    await openDanger(page);
    const first = await openDeleteDialog(page);
    await confirmWith(first, 'nao-e-a-senha-da-ana');
    await expect(fieldError(page, 'Senha')).toHaveText('Senha incorreta');
    await page.keyboard.press('Escape');
    await expect(first).toBeHidden();

    const dialog = await openDeleteDialog(page);

    await expect(dialog.getByLabel('Senha', { exact: true })).toHaveValue('');
    await expect(dialog).not.toContainText('Senha incorreta');
  });

  test('the deletion sends the email', async ({ page }) => {
    await openDanger(page);

    await confirmWith(await openDeleteDialog(page), ANA_PASSWORD);

    await expect(page).toHaveURL('/login?notice=account-deleted');
    expect(await emailsTo(ANA, 'account-deleted')).toHaveLength(1);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the tab shows the card and tells to turn JavaScript on', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);

    await page.goto(DANGER);

    await expect(card(page)).toBeVisible();
    await expect(deleteButton(page)).toBeVisible();
    await expect(visibleText(page, NO_SCRIPT)).toBeVisible();
  });

  test('the blocked tab shows the alert', async ({ page }) => {
    await addMember(ACME, BIA, 'member');
    await signInWithoutJavaScript(page);

    await page.goto(DANGER);

    await expect(card(page)).toContainText(SOLE_OWNER);
    await expect(card(page).getByRole('link', { name: 'Acme' })).toBeVisible();
    await expect(deleteButton(page)).toBeDisabled();
    await expect(visibleText(page, NO_SCRIPT)).toBeVisible();
  });
});

test('on a phone, the widest name of an organization fits the card and the dialog', async ({
  page,
}) => {
  expect(LONG_NAME).toHaveLength(100);
  const long = await createOrganization(LONG_NAME, [
    { email: ANA, role: 'owner' },
  ]);
  await openDanger(page);
  await page.setViewportSize({ width: 390, height: 844 });

  const dialog = await openDeleteDialog(page);
  await expect(dialog.getByRole('listitem')).toContainText([LONG_NAME]);
  expect(
    await dialog.evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  // Stacked, the confirmation over "Voltar".
  const [confirmBox, backBox] = await Promise.all([
    confirmButton(dialog).boundingBox(),
    dialog.getByRole('button', { name: 'Voltar' }).boundingBox(),
  ]);
  expect(backBox!.y).toBeGreaterThan(confirmBox!.y);
  expect(await overflowOf(page)).toBeLessThanOrEqual(0);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  await addMember(long, BIA, 'member');
  await page.reload();

  await expect(card(page).getByRole('link', { name: LONG_NAME })).toBeVisible();
  expect(
    await card(page).evaluate(
      (element) => element.scrollWidth - element.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);
  expect(await overflowOf(page)).toBeLessThanOrEqual(0);
});

for (const theme of ['light', 'dark'] as const) {
  test(`the tab Danger zone has no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    test.slow();
    await storeTheme(page, theme);
    await openDanger(page);
    const dialog = await openDeleteDialog(page);
    await confirmWith(dialog, 'nao-e-a-senha-da-ana');
    await expect(fieldError(page, 'Senha')).toHaveText('Senha incorreta');
    expect(await violationsOf(page)).toEqual([]);

    // Bia joins Acme: ana is its only owner, and the card is blocked.
    await addMember(ACME, BIA, 'member');
    await page.reload();
    await expect(card(page)).toContainText(SOLE_OWNER);
    expect(await violationsOf(page)).toEqual([]);
  });

  test(`"Excluir conta" under the pointer keeps the contrast, in the ${theme} theme`, async ({
    page,
  }) => {
    await storeTheme(page, theme);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openDanger(page);

    // The button of the card, then the one of the dialog.
    expect(await violationsOnHover(page, deleteButton(page))).toEqual([]);
    const dialog = await openDeleteDialog(page);
    expect(await violationsOnHover(page, confirmButton(dialog))).toEqual([]);
  });
}
