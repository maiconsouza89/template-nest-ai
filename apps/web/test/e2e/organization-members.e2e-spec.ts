import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  main,
  membersOf,
  membersOfAcme,
  resetAuth,
  setApiState,
  signIn,
  unverifyEmail,
  violationsOf,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const DETAIL = `/organizations/${ACME}/members`;
const QUESTION = `Remover ${BIA} da Acme?`;
const REMOVED = `${BIA} foi removido da organização`;

test.beforeEach(async ({ page }) => {
  await setApiState('ok');
  await resetAuth();
  await addMember(ACME, BIA, 'member');
  await signIn(page, ANA);
});

test.afterAll(() => setApiState('ok'));

/** The section of the members, of the page in sight. */
const membersSection = (page: Page) =>
  page.getByRole('region', { name: 'Membros' }).filter({ visible: true });
const memberRow = (page: Page, email: string) =>
  membersSection(page).getByRole('listitem').filter({ hasText: email });

/** Opens the confirmation of the removal of bia, from her row. */
async function askToRemoveBia(page: Page) {
  await page.goto(DETAIL);
  await memberRow(page, BIA).getByRole('link', { name: 'Remover' }).click();
  await expect(visibleText(page, QUESTION)).toBeVisible();
}

test('CA-16: asks before removing', async ({ page }) => {
  await page.goto(DETAIL);
  // Not on the row of who sees the page: that is leaving.
  await expect(
    memberRow(page, ANA).getByRole('link', { name: 'Remover' }),
  ).toHaveCount(0);

  await memberRow(page, BIA).getByRole('link', { name: 'Remover' }).click();

  await expect(visibleText(page, QUESTION)).toBeVisible();
  await expect(
    memberRow(page, BIA).getByRole('button', { name: 'Remover' }),
  ).toBeVisible();
  await expect(
    memberRow(page, BIA).getByRole('link', { name: 'Voltar' }),
  ).toBeVisible();
  expect(await membersOfAcme()).toContain(BIA);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-17: removes a member', async ({ page }) => {
  await askToRemoveBia(page);

  await memberRow(page, BIA).getByRole('button', { name: 'Remover' }).click();

  await expect(page.getByRole('status')).toHaveText(REMOVED);
  await expect(memberRow(page, BIA)).toHaveCount(0);
  expect(await membersOfAcme()).not.toContain(BIA);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-18: going back changes nothing', async ({ page }) => {
  await askToRemoveBia(page);

  await memberRow(page, BIA).getByRole('link', { name: 'Voltar' }).click();

  await expect(page).toHaveURL(DETAIL);
  await expect(visibleText(page, QUESTION)).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveCount(0);
  await expect(memberRow(page, BIA)).toBeVisible();
  expect(await membersOfAcme()).toContain(BIA);
});

test('tells why the API refused the removal', async ({ page }) => {
  await askToRemoveBia(page);
  await unverifyEmail(ANA);

  await memberRow(page, BIA).getByRole('button', { name: 'Remover' }).click();

  const refused = main(page).getByRole('alert').filter({ visible: true });
  await expect(refused).toContainText(
    'Confirme seu email para mudar a organização.',
  );
  await expect(
    refused.getByRole('link', { name: 'Ir para a conta' }),
  ).toHaveAttribute('href', '/account');
  await expect(memberRow(page, BIA)).toBeVisible();
  expect(await membersOfAcme()).toContain(BIA);
  expect(await violationsOf(page)).toEqual([]);
});

// 06-papeis

const CAIO = 'caio@example.com';
const STEP_DOWN = 'Deixar de ser proprietário da Acme?';
const LAST_OWNER =
  'A organização precisa de outro proprietário. Promova outro membro antes.';

/** The role of the member of `email`, as their row tells it. */
const roleIn = (page: Page, email: string) =>
  memberRow(page, email).getByText(/ · desde /);

/** Chooses `role` in the row of `email` and asks to change it. */
async function chooseRole(page: Page, email: string, role: string) {
  const row = memberRow(page, email);
  await row.getByRole('combobox', { name: `Papel de ${email}` }).selectOption({
    label: role,
  });
  await row.getByRole('button', { name: 'Mudar papel' }).click();
}

/** ana asks to change her own role to `role`, up to the confirmation. */
async function askToStepDown(page: Page, role: string) {
  await page.goto(DETAIL);
  await chooseRole(page, ANA, role);
  await expect(visibleText(page, STEP_DOWN)).toBeVisible();
}

const roleOfAcme = async (email: string) =>
  (await membersOf(ACME)).find((member) => member.email === email)?.role;

test('CA-13: changes the role of a member', async ({ page }) => {
  await page.goto(DETAIL);

  await chooseRole(page, BIA, 'administrador');

  await expect(page.getByRole('status')).toHaveText(`Papel de ${BIA} alterado`);
  await expect(roleIn(page, BIA)).toHaveText(/^administrador · desde/);
  expect(await roleOfAcme(BIA)).toBe('admin');
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-14: stops being an owner after confirming', async ({ page }) => {
  await addMember(ACME, CAIO, 'owner');
  await askToStepDown(page, 'membro');
  expect(await violationsOf(page)).toEqual([]);

  await memberRow(page, ANA)
    .getByRole('button', { name: 'Deixar de ser proprietário' })
    .click();

  await expect(page.getByRole('status')).toHaveText(`Papel de ${ANA} alterado`);
  await expect(roleIn(page, ANA)).toHaveText(/^membro · desde/);
  await expect(
    main(page).getByRole('button', { name: 'Mudar papel' }),
  ).toHaveCount(0);
  await expect(
    main(page).getByRole('button', { name: 'Convidar' }),
  ).toHaveCount(0);
  expect(await roleOfAcme(ANA)).toBe('member');
});

test('CA-15: the last owner cannot step down', async ({ page }) => {
  await askToStepDown(page, 'administrador');

  await memberRow(page, ANA)
    .getByRole('button', { name: 'Deixar de ser proprietário' })
    .click();

  const refused = main(page).getByRole('alert').filter({ visible: true });
  await expect(refused).toContainText(LAST_OWNER);
  await expect(roleIn(page, ANA)).toHaveText(/^proprietário · desde/);
  expect(await roleOfAcme(ANA)).toBe('owner');
  expect(await violationsOf(page)).toEqual([]);
});

test('going back from stepping down changes no role', async ({ page }) => {
  await addMember(ACME, CAIO, 'owner');
  await askToStepDown(page, 'membro');

  await memberRow(page, ANA).getByRole('link', { name: 'Voltar' }).click();

  await expect(page).toHaveURL(DETAIL);
  await expect(visibleText(page, STEP_DOWN)).toHaveCount(0);
  await expect(roleIn(page, ANA)).toHaveText(/^proprietário · desde/);
  expect(await roleOfAcme(ANA)).toBe('owner');
});
