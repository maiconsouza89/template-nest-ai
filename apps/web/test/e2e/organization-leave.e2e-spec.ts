import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  main,
  membersOfAcme,
  resetAuth,
  setApiState,
  signIn,
  violationsOf,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const DETAIL = `/organizations/${ACME}`;
const QUESTION = 'Sair da Acme?';
const LAST_OWNER =
  'A organização precisa de outro proprietário. Promova outro membro antes.';

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
  await addMember(ACME, BIA, 'member');
});

test.afterAll(() => setApiState('ok'));

/** The section of leaving, of the page in sight. */
const leaveSection = (page: Page) =>
  page
    .getByRole('region', { name: 'Sair da organização' })
    .filter({ visible: true });

/** Opens the page of Acme as `account` and the confirmation of leaving it. */
async function askToLeave(page: Page, account: string) {
  await signIn(page, account);
  await page.goto(DETAIL);
  await leaveSection(page)
    .getByRole('link', { name: 'Sair da organização' })
    .click();
  await expect(visibleText(page, QUESTION)).toBeVisible();
}

test('CA-19: leaves the organization', async ({ page }) => {
  await askToLeave(page, BIA);
  expect(await violationsOf(page)).toEqual([]);

  await leaveSection(page).getByRole('button', { name: 'Sair' }).click();

  await expect(page).toHaveURL(/\/organizations\?/);
  expect(new URL(page.url()).pathname).toBe('/organizations');
  await expect(main(page).getByRole('status')).toHaveText('Você saiu da Acme');
  await expect(main(page).getByRole('link', { name: 'Acme' })).toHaveCount(0);
  expect(await membersOfAcme()).not.toContain(BIA);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-20: the last owner cannot leave', async ({ page }) => {
  await askToLeave(page, ANA);

  await leaveSection(page).getByRole('button', { name: 'Sair' }).click();

  const refused = main(page).getByRole('alert').filter({ visible: true });
  await expect(refused).toContainText(LAST_OWNER);
  expect(new URL(page.url()).pathname).toBe(DETAIL);
  await expect(visibleText(page, 'Seu papel: proprietário')).toBeVisible();
  expect(await membersOfAcme()).toContain(ANA);
  expect(await violationsOf(page)).toEqual([]);
});

test('going back changes nothing', async ({ page }) => {
  await askToLeave(page, BIA);

  await leaveSection(page).getByRole('link', { name: 'Voltar' }).click();

  await expect(page).toHaveURL(DETAIL);
  await expect(visibleText(page, QUESTION)).toHaveCount(0);
  await expect(
    leaveSection(page).getByRole('link', { name: 'Sair da organização' }),
  ).toBeVisible();
  expect(await membersOfAcme()).toContain(BIA);
});
