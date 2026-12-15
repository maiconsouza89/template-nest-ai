import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION, memberCursor } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  CARLA,
  createOrganization,
  dropMember,
  email,
  field,
  fillLogin,
  invitationsOf,
  invite,
  main,
  membersOf,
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
const FORBIDDEN = 'Você não tem mais permissão para isso.';
const ENABLE_JAVASCRIPT =
  'Para ver e gerir as organizações, ligue o JavaScript do navegador.';

const detailPath = (organizationId: string) =>
  `/organizations/${organizationId}`;

/** The section of the members, of the page in sight. */
const membersSection = (page: Page) =>
  page.getByRole('region', { name: 'Membros' }).filter({ visible: true });
const memberRow = (page: Page, account: string) =>
  membersSection(page).getByRole('listitem').filter({ hasText: account });
const invitationsSection = (page: Page) =>
  page
    .getByRole('region', { name: 'Convites pendentes' })
    .filter({ visible: true });
const removeLinks = (page: Page) =>
  main(page).getByRole('link', { name: 'Remover' }).filter({ visible: true });
const roleSelects = (page: Page) =>
  main(page)
    .getByRole('combobox', { name: /^Papel de / })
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

/** bia opens Acme as an admin, and is made a member by another page. */
async function openAsDemotedAdmin(page: Page) {
  const acme = await acmeWithAnAdmin();
  await open(page, BIA, acme);
  await setMemberRole(acme, BIA, 'member');
  return acme;
}

/** The page tells the refusal, and shows Acme to a member. */
async function expectRefusedAsMember(page: Page) {
  await expect(refusal(page)).toContainText(FORBIDDEN);
  await expect(visibleText(page, 'Seu papel: membro')).toBeVisible();
}

/** Signs `account` in and opens the page of the organization of `id`. */
async function open(page: Page, account: string, id: string) {
  await signIn(page, account);
  await page.goto(detailPath(id));
  await expect(membersSection(page)).toBeVisible();
}

/** Opens the confirmation of the removal of `account`, from their row. */
async function askToRemove(page: Page, account: string, name = 'Acme') {
  await memberRow(page, account).getByRole('link', { name: 'Remover' }).click();
  await expect(
    visibleText(page, `Remover ${account} da ${name}?`),
  ).toBeVisible();
}

test('CA-11: a member only sees and leaves', async ({ page }) => {
  await addMember(ACME, BIA, 'member');
  await invite(CARLA);

  await open(page, BIA, ACME);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme');
  await expect(memberRow(page, ANA)).toBeVisible();
  await expect(memberRow(page, BIA)).toBeVisible();
  await expect(
    main(page).getByRole('link', { name: 'Sair da organização' }),
  ).toBeVisible();
  await expect(field(page, 'Nome')).toHaveCount(0);
  await expect(
    main(page).getByRole('button', { name: 'Convidar' }),
  ).toHaveCount(0);
  await expect(invitationsSection(page)).toHaveCount(0);
  await expect(roleSelects(page)).toHaveCount(0);
  await expect(removeLinks(page)).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-12: an admin manages only the members', async ({ page }) => {
  const acme = await acmeWithAnAdmin();

  await open(page, BIA, acme);

  await expect(removeLinks(page)).toHaveCount(1);
  await expect(
    memberRow(page, CAIO).getByRole('link', { name: 'Remover' }),
  ).toBeVisible();
  await expect(roleSelects(page)).toHaveCount(0);
  await expect(
    invitationsSection(page)
      .getByLabel('Papel', { exact: true })
      .locator('option'),
  ).toHaveText(['membro']);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-28: a removal refused by a role that changed', async ({ page }) => {
  const acme = await acmeWithAnAdmin();
  await open(page, BIA, acme);
  // After the confirmation opens: the click renders the page again.
  await askToRemove(page, CAIO);
  await setMemberRole(acme, BIA, 'member');

  await memberRow(page, CAIO).getByRole('button', { name: 'Remover' }).click();

  await expectRefusedAsMember(page);
  await expect(removeLinks(page)).toHaveCount(0);
  expect((await membersOf(acme)).map((member) => member.email)).toContain(CAIO);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-28: a rename refused by a role that changed', async ({ page }) => {
  await openAsDemotedAdmin(page);

  await field(page, 'Nome').fill('Acme Brasil');
  await page.getByRole('button', { name: 'Salvar nome' }).click();

  await expectRefusedAsMember(page);
  await expect(field(page, 'Nome')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme');
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-28: an invitation refused by a role that changed', async ({
  page,
}) => {
  const acme = await openAsDemotedAdmin(page);

  await email(page).fill(CARLA);
  await invitationsSection(page)
    .getByRole('button', { name: 'Convidar' })
    .click();

  await expectRefusedAsMember(page);
  await expect(invitationsSection(page)).toHaveCount(0);
  expect(await invitationsOf(acme)).toEqual([]);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-29: a target that is gone', async ({ page }) => {
  await addMember(ACME, BIA, 'member');
  await open(page, ANA, ACME);
  await askToRemove(page, BIA);
  await dropMember(ACME, BIA);

  await memberRow(page, BIA).getByRole('button', { name: 'Remover' }).click();

  await expect(refusal(page)).toContainText(
    `${BIA} não está mais na organização.`,
  );
  await expect(memberRow(page, BIA)).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);
});

test('the row of a removal asked shows only its confirmation', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await open(page, ANA, ACME);

  await askToRemove(page, BIA);

  await expect(
    memberRow(page, BIA).getByRole('button', { name: 'Remover' }),
  ).toBeVisible();
  await expect(
    memberRow(page, BIA).getByRole('combobox', { name: `Papel de ${BIA}` }),
  ).toHaveCount(0);
});

test('the removal keeps the cursors of the page', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    ...Array.from({ length: 20 }, (_, index) => ({
      email: `membro-${String(index + 1).padStart(2, '0')}@example.com`,
      role: 'member' as const,
    })),
  ]);
  const members = await membersOf(acme);
  expect(members).toHaveLength(21);
  // A member after the cursor that is not ana: her row has no removal.
  const target = members.findLast((member) => member.email !== ANA)!;
  const before = members[members.indexOf(target) - 1];
  const cursors = new URLSearchParams({
    membersCursor: memberCursor(before),
    invitationsCursor: '0198c0de-0000-7000-9000-000000000100',
  });
  await signIn(page, ANA);
  await page.goto(`${detailPath(acme)}?${cursors}`);

  const remove = memberRow(page, target.email).getByRole('link', {
    name: 'Remover',
  });
  await expect(remove).toHaveAttribute(
    'href',
    `${detailPath(acme)}?remove=${target.userId}&${cursors}`,
  );
  await remove.click();

  await expect(
    memberRow(page, target.email).getByRole('link', { name: 'Voltar' }),
  ).toHaveAttribute('href', `${detailPath(acme)}?${cursors}`);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-30: asks for JavaScript', async ({ page }) => {
    // Not `signIn()`: without JavaScript, what is streamed stays hidden.
    await page.goto('/login');
    await fillLogin(page, ANA);
    await expect(page).toHaveURL('/account');

    for (const path of ['/organizations', detailPath(ACME)]) {
      await page.goto(path);

      // No axe here: it runs as a script in the page.
      await expect(visibleText(page, ENABLE_JAVASCRIPT)).toBeVisible();
    }
  });
});
