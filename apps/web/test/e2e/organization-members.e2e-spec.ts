import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  main,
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
const DETAIL = `/organizations/${ACME}`;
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
