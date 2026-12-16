import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  CARLA,
  createOrganization,
  dropMember,
  email,
  field,
  invitationsOf,
  invite,
  main,
  memberMenuButton,
  membersOf,
  openMemberDialog,
  openMemberMenu,
  resetAuth,
  setApiState,
  setMemberRole,
  signIn,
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

const ACME = FAKE_ORGANIZATION.id;
const CAIO = 'caio@example.com';
const DUDA = 'duda@example.com';
const FORBIDDEN = 'Você não tem mais permissão para isso.';

/** A tab of the area of the organization of `organizationId`. */
const detailPath = (
  organizationId: string,
  tab: '' | 'members' | 'invitations' | 'danger' = 'members',
) => `/organizations/${organizationId}${tab && `/${tab}`}`;

// The rows of the members, without the one of the headers.
const memberRow = (page: Page, account: string) =>
  main(page)
    .getByRole('table')
    .locator('tbody tr')
    .filter({ hasText: account });
const invitationsSection = (page: Page) =>
  page
    .getByRole('region', { name: 'Convites pendentes' })
    .filter({ visible: true });
// Every menu "⋯" of the rows in sight.
const memberMenus = (page: Page) =>
  main(page)
    .getByRole('button', { name: /^Ações de / })
    .filter({ visible: true });
const refusal = (page: Page) =>
  main(page).getByRole('alert').filter({ visible: true });

/** Acme with ana as its owner, bia as an admin and caio as a member. */
const acmeWithAnAdmin = () =>
  createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: BIA, role: 'admin' },
    { email: CAIO, role: 'member' },
  ]);

/** bia opens a tab of Acme as an admin, and is made a member by another page. */
async function openAsDemotedAdmin(
  page: Page,
  tab: Parameters<typeof detailPath>[1],
) {
  const acme = await acmeWithAnAdmin();
  await open(page, BIA, acme, tab);
  await setMemberRole(acme, BIA, 'member');
  return acme;
}

/** The page tells the refusal, and shows Acme to a member. */
async function expectRefusedAsMember(page: Page) {
  await expect(refusal(page)).toContainText(FORBIDDEN);
  await expect(visibleText(page, 'Membro')).toBeVisible();
}

/** Signs `account` in and opens the tab `tab` of the organization of `id`. */
async function open(
  page: Page,
  account: string,
  id: string,
  tab: Parameters<typeof detailPath>[1] = 'members',
) {
  await signIn(page, account);
  await page.goto(detailPath(id, tab));
  await expect(
    main(page).getByRole('heading', { level: 1, name: 'Acme' }),
  ).toBeVisible();
}

/** Opens the dialog of the removal of `account`, from their menu. The dialog. */
const askToRemove = (page: Page, account: string) =>
  openMemberDialog(
    page,
    account,
    'Remover da organização',
    `Remover ${account} da Acme?`,
  );

test('a member only sees and leaves', async ({ page }) => {
  await addMember(ACME, BIA, 'member');
  await invite(CARLA);

  await open(page, BIA, ACME);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme');
  await expect(memberRow(page, ANA)).toBeVisible();
  await expect(memberRow(page, BIA)).toBeVisible();
  await expect(
    main(page).getByRole('button', { name: 'Convidar' }),
  ).toHaveCount(0);
  await expect(invitationsSection(page)).toHaveCount(0);
  await expect(memberMenus(page)).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);

  await page.goto(detailPath(ACME, 'danger'));
  await expect(
    main(page).getByRole('button', { name: 'Sair da organização' }),
  ).toBeVisible();

  await page.goto(detailPath(ACME, ''));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme');
  await expect(field(page, 'Nome')).toHaveCount(0);
});

test('CA-18: what an admin may in the table', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: BIA, role: 'admin' },
    { email: DUDA, role: 'member' },
  ]);
  await open(page, BIA, acme);

  const menu = await openMemberMenu(page, DUDA);

  await expect(menu.getByRole('menuitem')).toHaveText([
    'Remover da organização',
  ]);
  await expect(memberMenuButton(page, ANA)).toHaveCount(0);
  await expect(memberMenuButton(page, BIA)).toHaveCount(0);
  await expect(memberMenus(page)).toHaveCount(1);
  expect(await violationsOf(page)).toEqual([]);
});

test('an admin invites only as a member', async ({ page }) => {
  const acme = await acmeWithAnAdmin();

  await open(page, BIA, acme);

  await expect(memberMenus(page)).toHaveCount(1);
  await expect(memberMenuButton(page, CAIO)).toBeVisible();

  await page.goto(detailPath(acme, 'invitations'));
  await expect(
    invitationsSection(page)
      .getByLabel('Papel', { exact: true })
      .locator('option'),
  ).toHaveText(['membro']);
  expect(await violationsOf(page)).toEqual([]);
});

test('a removal refused by a role that changed', async ({ page }) => {
  const acme = await acmeWithAnAdmin();
  await open(page, BIA, acme);
  const dialog = await askToRemove(page, CAIO);
  await setMemberRole(acme, BIA, 'member');

  await dialog.getByRole('button', { name: 'Remover' }).click();

  await expectRefusedAsMember(page);
  await expect(page).toHaveURL(new RegExp(`^[^?]*/organizations/${acme}\\?`));
  await page.goto(detailPath(acme, 'members'));
  await expect(memberMenus(page)).toHaveCount(0);
  expect((await membersOf(acme)).map((member) => member.email)).toContain(CAIO);
  expect(await violationsOf(page)).toEqual([]);
});

test('a rename refused by a role that changed', async ({ page }) => {
  await openAsDemotedAdmin(page, '');

  await field(page, 'Nome').fill('Acme Brasil');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expectRefusedAsMember(page);
  await expect(field(page, 'Nome')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme');
  expect(await violationsOf(page)).toEqual([]);
});

test('an invitation refused by a role that changed', async ({ page }) => {
  const acme = await openAsDemotedAdmin(page, 'invitations');

  await email(page).fill(CARLA);
  await invitationsSection(page)
    .getByRole('button', { name: 'Convidar' })
    .click();

  await expectRefusedAsMember(page);
  await expect(invitationsSection(page)).toHaveCount(0);
  expect(await invitationsOf(acme)).toEqual([]);
  expect(await violationsOf(page)).toEqual([]);
});

test('a target that is gone', async ({ page }) => {
  await addMember(ACME, BIA, 'member');
  await open(page, ANA, ACME);
  const dialog = await askToRemove(page, BIA);
  await dropMember(ACME, BIA);

  await dialog.getByRole('button', { name: 'Remover' }).click();

  await expect(refusal(page)).toContainText(
    `${BIA} não está mais na organização.`,
  );
  await expect(memberRow(page, BIA)).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);
});
