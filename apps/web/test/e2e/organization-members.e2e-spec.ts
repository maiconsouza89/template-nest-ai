import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION, memberCursor } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  chooseOption,
  chosenOption,
  createOrganization,
  expectBelow,
  expectListByField,
  main,
  memberMenuButton,
  membersOf,
  membersOfAcme,
  nameAccount,
  openMemberDialog,
  openMemberMenu,
  resetAuth,
  setApiState,
  signIn,
  unverifyEmail,
  violationsOf,
  successToast,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const MEMBERS = `/organizations/${ACME}/members`;
const CAIO = 'caio@example.com';
const REMOVE_BIA = `Remover ${BIA} da Acme?`;
const REMOVED = `${BIA} foi removido da organização`;
const STEP_DOWN = 'Deixar de ser proprietário';
const LAST_OWNER =
  'A organização precisa de outro proprietário. Promova outro membro antes.';
const UNAVAILABLE = 'Não foi possível carregar os membros.';

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const table = (page: Page) => main(page).getByRole('table');
// The rows of the members, without the one of the headers.
const rows = (page: Page) => table(page).locator('tbody tr');
const rowOf = (page: Page, email: string) =>
  rows(page).filter({ hasText: email });
// The email of each row, below the name: without the letters of the
// avatar, the name or the badge "Você".
const emails = (page: Page) =>
  rows(page).locator('td:first-child [data-slot="person-email"]');
const loadMore = (page: Page) =>
  main(page).getByRole('button', { name: 'Carregar mais' });
const search = (page: Page) =>
  main(page).getByRole('searchbox', { name: 'Buscar membros' });
const roleOfAcme = async (email: string) =>
  (await membersOf(ACME)).find((member) => member.email === email)?.role;
/** Opens the dialog that changes the role of the member of `email`. */
const openChangeRole = (page: Page, email: string) =>
  openMemberDialog(page, email, 'Mudar papel', `Mudar papel de ${email}`);
const openRemoveBia = (page: Page) =>
  openMemberDialog(page, BIA, 'Remover da organização', REMOVE_BIA);

/** The URLs the page goes through from now on. */
function trackUrls(page: Page): URL[] {
  const urls: URL[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) urls.push(new URL(frame.url()));
  });
  return urls;
}

/** ana opens the tab Members of Acme, with bia as a member. */
async function openWithBia(page: Page) {
  await addMember(ACME, BIA, 'member');
  await signIn(page, ANA);
  await page.goto(MEMBERS);
  await expect(rowOf(page, BIA)).toBeVisible();
}

/** An Acme of its own: ana, its owner, and `count` members with no account. */
const crowdedAcme = (count: number) =>
  createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    ...Array.from({ length: count }, (_, index) => ({
      email: `membro-${String(index + 1).padStart(2, '0')}@example.com`,
      role: 'member' as const,
    })),
  ]);

test('CA-15: the table of the members', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openWithBia(page);

  await expect(table(page).getByRole('columnheader')).toHaveText([
    'Membro',
    'Papel',
    'Desde',
    'Ações',
  ]);
  const ana = rowOf(page, ANA);
  await expect(ana).toContainText(`${ANA}Você`);
  await expect(
    ana.locator('[data-slot="badge"]', { hasText: 'Você' }),
  ).toBeVisible();
  await expect(ana).toContainText('Proprietário');
  await expect(ana).toContainText('01/12/2026');
  await expect(rowOf(page, BIA)).toContainText('Membro');
  expect(await violationsOf(page)).toEqual([]);

  const menu = await openMemberMenu(page, ANA);

  await expect(menu.getByRole('menuitem')).toHaveText(['Mudar papel']);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-16: changes the role through the dialog', async ({ page }) => {
  const urls = trackUrls(page);
  await openWithBia(page);
  const dialog = await openChangeRole(page, BIA);
  await expectListByField(page, dialog, 'Papel');

  await chooseOption(page, 'Papel', 'Administrador');
  await dialog.getByRole('button', { name: 'Salvar' }).click();

  await expect(successToast(page)).toHaveText(`Papel de ${BIA} alterado`);
  await expect(dialog).toHaveCount(0);
  await expect(rowOf(page, BIA)).toContainText('Administrador');
  expect(await roleOfAcme(BIA)).toBe('admin');
  expect(urls.length).toBeGreaterThan(0);
  expect(urls.filter((url) => url.searchParams.has('changeRole'))).toEqual([]);
});

test('CA-17: removes through the dialog', async ({ page }) => {
  const urls = trackUrls(page);
  await openWithBia(page);
  const dialog = await openRemoveBia(page);
  await expect(dialog).toContainText(
    `${BIA} deixa de ver as tarefas e os membros da Acme e recebe um e-mail avisando.`,
  );

  await dialog.getByRole('button', { name: 'Remover' }).click();

  await expect(successToast(page)).toHaveText(REMOVED);
  await expect(rowOf(page, BIA)).toHaveCount(0);
  expect(await membersOfAcme()).not.toContain(BIA);
  // By the parameter: the notice `member-removed` has "remove" in it.
  expect(urls.filter((url) => url.searchParams.has('remove'))).toEqual([]);
});

test('CA-21: searches the members of the tab', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: 'bianca@example.com', role: 'member' },
    { email: CAIO, role: 'member' },
  ]);
  await signIn(page, ANA);
  await page.goto(`/organizations/${acme}/members`);
  await expect(rows(page)).toHaveCount(3);

  await search(page).fill('bia');
  await search(page).press('Enter');

  await expect(page).toHaveURL(`/organizations/${acme}/members?q=bia`);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('bianca@example.com');

  await search(page).fill('zz');
  await main(page).getByRole('button', { name: 'Buscar' }).click();

  await expect(main(page)).toContainText('Nenhum membro encontrado');
  await expect(main(page)).toContainText(
    'Nenhum email da organização tem “zz”.',
  );
  await expect(table(page)).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);

  await main(page).getByRole('link', { name: 'Limpar busca' }).click();

  await expect(page).toHaveURL(`/organizations/${acme}/members`);
  await expect(rows(page)).toHaveCount(3);
  await expect(search(page)).toHaveValue('');
});

test('CA-22: "Carregar mais" adds the next members, without the cursor in the URL', async ({
  page,
}) => {
  const acme = await crowdedAcme(24);
  const path = `/organizations/${acme}/members`;
  await signIn(page, ANA);
  await page.goto(path);
  await expect(rows(page)).toHaveCount(20);

  await loadMore(page).click();

  await expect(rows(page)).toHaveCount(25);
  const shown = await emails(page).allTextContents();
  expect(new Set(shown).size).toBe(25);
  expect(new Set(shown)).toEqual(
    new Set((await membersOf(acme)).map(({ email }) => email)),
  );
  await expect(loadMore(page)).toHaveCount(0);
  await expect(page).toHaveURL(path);
});

test('CA-34: the members on a phone', async ({ page }) => {
  await addMember(ACME, BIA, 'member');
  await signIn(page, ANA);
  // After the login: on a phone, the menu with the account is closed.
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto(MEMBERS);

  const bia = main(page).getByRole('listitem').filter({ hasText: BIA });
  await expect(bia).toBeVisible();
  await expect(table(page)).toBeHidden();
  await expect(bia).toContainText('Membro');
  await expect(bia).toContainText('01/12/2026');
  await expect(
    bia.getByRole('button', { name: `Ações de ${BIA}` }),
  ).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);

  await openMemberMenu(page, BIA);
  expect(await violationsOf(page)).toEqual([]);
});

test('the menu "⋯" of another member has both actions', async ({ page }) => {
  await openWithBia(page);

  const menu = await openMemberMenu(page, BIA);

  await expect(menu.getByRole('menuitem')).toHaveText([
    'Mudar papel',
    'Remover da organização',
  ]);
  await expect(memberMenuButton(page, BIA)).toHaveCount(1);
});

test('"Cancelar" in the dialog of the role changes nothing; "Salvar" waits for another role', async ({
  page,
}) => {
  await openWithBia(page);
  const dialog = await openChangeRole(page, BIA);
  const save = dialog.getByRole('button', { name: 'Salvar' });
  await expect(dialog).toContainText(`Escolha o papel de ${BIA} na Acme.`);
  await expect(save).toBeDisabled();
  expect(await violationsOf(page)).toEqual([]);

  await chooseOption(page, 'Papel', 'Administrador');
  await expect(save).toBeEnabled();
  await chooseOption(page, 'Papel', 'Membro');
  await expect(save).toBeDisabled();
  await chooseOption(page, 'Papel', 'Proprietário');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();

  await expect(dialog).toHaveCount(0);
  await expect(rowOf(page, BIA)).toContainText('Membro');
  expect(await roleOfAcme(BIA)).toBe('member');

  // Opened again, the dialog starts from the role of the member.
  await openChangeRole(page, BIA);
  await expect(chosenOption(page, 'Papel')).toHaveText('Membro');
});

test('"Cancelar" in the dialog of the removal changes nothing', async ({
  page,
}) => {
  await openWithBia(page);
  const dialog = await openRemoveBia(page);
  expect(await violationsOf(page)).toEqual([]);

  await dialog.getByRole('button', { name: 'Cancelar' }).click();

  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(MEMBERS);
  await expect(successToast(page)).toHaveCount(0);
  expect(await membersOfAcme()).toContain(BIA);
});

test('stops being an owner, with another owner', async ({ page }) => {
  await addMember(ACME, CAIO, 'owner');
  await openWithBia(page);
  const dialog = await openChangeRole(page, ANA);
  await expect(dialog).toContainText('Escolha o seu papel na Acme.');
  await expect(dialog).not.toContainText(STEP_DOWN);

  await chooseOption(page, 'Papel', 'Membro');

  await expect(dialog).toContainText(STEP_DOWN);
  await expect(dialog).toContainText(
    'Você passa a ser membro e deixa de poder mudar papéis, transferir e excluir a Acme.',
  );
  expect(await violationsOf(page)).toEqual([]);

  await dialog.getByRole('button', { name: 'Salvar' }).click();

  await expect(successToast(page)).toHaveText(`Papel de ${ANA} alterado`);
  await expect(main(page).locator('header')).toContainText('Membro');
  await expect(rowOf(page, ANA)).toContainText('Membro');
  await expect(
    main(page).getByRole('button', { name: /^Ações de / }),
  ).toHaveCount(0);
  expect(await roleOfAcme(ANA)).toBe('member');
});

test('the only owner cannot step down: the dialog tells why', async ({
  page,
}) => {
  await openWithBia(page);
  const dialog = await openChangeRole(page, ANA);

  await chooseOption(page, 'Papel', 'Administrador');
  await dialog.getByRole('button', { name: 'Salvar' }).click();

  const error = dialog.getByRole('alert');
  await expect(error).toContainText('Não foi possível mudar o papel');
  await expect(error).toContainText(LAST_OWNER);
  await expect(dialog).toBeVisible();
  expect(await roleOfAcme(ANA)).toBe('owner');
  expect(await violationsOf(page)).toEqual([]);

  // Opened again, the dialog has no error of the try before.
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(rowOf(page, ANA)).toContainText('Proprietário');
  await openChangeRole(page, ANA);
  await expect(dialog.getByRole('alert')).toHaveCount(0);
});

test('tells, in the dialog, an email not verified', async ({ page }) => {
  await openWithBia(page);
  const dialog = await openRemoveBia(page);
  await unverifyEmail(ANA);

  await dialog.getByRole('button', { name: 'Remover' }).click();

  const error = dialog.getByRole('alert');
  await expect(error).toContainText('Não foi possível remover o membro');
  await expect(error).toContainText(
    'Confirme seu email para mudar a organização.',
  );
  await expect(
    error.getByRole('link', { name: 'Ir para a conta' }),
  ).toHaveAttribute('href', '/account');
  expect(await membersOfAcme()).toContain(BIA);
  expect(await violationsOf(page)).toEqual([]);
});

test('tells, in the dialog, when the API does not answer the removal', async ({
  page,
}) => {
  await openWithBia(page);
  const dialog = await openRemoveBia(page);
  await setApiState('offline');

  await dialog.getByRole('button', { name: 'Remover' }).click();

  await expect(dialog.getByRole('alert')).toContainText(
    'Não foi possível remover o membro',
  );
  await expect(dialog).toBeVisible();
  await setApiState('ok');
  expect(await membersOfAcme()).toContain(BIA);
});

test('"Carregar mais" tells when the API does not answer, and stays', async ({
  page,
}) => {
  const acme = await crowdedAcme(20);
  await signIn(page, ANA);
  await page.goto(`/organizations/${acme}/members`);
  await expect(rows(page)).toHaveCount(20);
  await setApiState('offline');

  await loadMore(page).click();

  await expect(main(page).getByRole('alert')).toContainText(UNAVAILABLE);
  await expect(rows(page)).toHaveCount(20);
  await expect(loadMore(page)).toBeVisible();
});

test('a cursor in the URL, of an old link, opens the first page', async ({
  page,
}) => {
  const acme = await crowdedAcme(20);
  const members = await membersOf(acme);
  await signIn(page, ANA);

  await page.goto(
    `/organizations/${acme}/members?membersCursor=${memberCursor(members[19])}`,
  );

  // The first 20 of the API: they joined the same day, in the order of
  // their ids.
  await expect(emails(page)).toHaveText(
    members.slice(0, 20).map(({ email }) => email),
  );
  await expect(loadMore(page)).toBeVisible();
});

/**
 * Expects, in `scope`, the person with the avatar of `initials`, `name` on
 * the line on top and `email` on the one below it.
 */
async function expectPerson(
  scope: Locator,
  { initials, name, email }: { initials: string; name: string; email: string },
) {
  await expect(scope.locator('[data-slot="avatar"]')).toHaveText(initials);
  const nameLine = scope.locator('[data-slot="person-name"]');
  const emailLine = scope.locator('[data-slot="person-email"]');
  await expect(nameLine).toHaveText(name);
  await expect(emailLine).toHaveText(email);
  await expectBelow(nameLine, emailLine);
}

test('CA-29 (005-conta-redesign): the people of Acme, with and without a name', async ({
  page,
}) => {
  await nameAccount(ANA, 'Ana Souza');
  await page.setViewportSize({ width: 1440, height: 900 });

  await openWithBia(page);

  await expectPerson(rowOf(page, ANA), {
    initials: 'AS',
    name: 'Ana Souza',
    email: ANA,
  });
  await expectPerson(rowOf(page, BIA), {
    initials: 'BI',
    name: 'Sem nome',
    email: BIA,
  });
  expect(await violationsOf(page)).toEqual([]);
});

// A name of 100 characters, and an email that does not fit either.
const LONG_NAME =
  `Mariana Albuquerque Figueiredo de Vasconcelos ${'Cavalcanti '.repeat(5)}`
    .slice(0, 100)
    .padEnd(100, 'a');
const LONG_EMAIL =
  'mariana.albuquerque.figueiredo.de.vasconcelos@consultoria-exemplo.com.br';

/**
 * Expects the lines of the person in `cell` inside it and to the left of
 * the menu "⋯" of `email`, whole and in sight, and the `long` one cut with
 * an ellipsis.
 */
async function expectCut(
  page: Page,
  cell: Locator,
  email: string,
  long: 'name' | 'email',
) {
  const [cellBox, menuBox] = await Promise.all([
    cell.boundingBox(),
    memberMenuButton(page, email).boundingBox(),
  ]);
  for (const slot of ['name', 'email'] as const) {
    const line = cell.locator(`[data-slot="person-${slot}"]`);
    const box = (await line.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(cellBox!.x + cellBox!.width);
    expect(box.x + box.width).toBeLessThanOrEqual(menuBox!.x);
    await expect(line).toHaveCSS('text-overflow', 'ellipsis');
    expect(
      await line.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    ).toBe(slot === long);
  }
  await expect(memberMenuButton(page, email)).toBeInViewport();
}

test('the longest name and email are cut with an ellipsis, in the table and on a phone', async ({
  page,
}) => {
  expect(LONG_NAME).toHaveLength(100);
  await nameAccount(BIA, LONG_NAME);
  await addMember(ACME, LONG_EMAIL, 'member');
  // A computer narrow enough to cut them: at 1440, the list is wide and
  // they fit.
  await page.setViewportSize({ width: 900, height: 900 });
  await openWithBia(page);

  await expect(
    rowOf(page, BIA).locator('[data-slot="person-name"]'),
  ).toHaveText(LONG_NAME);
  // The menu "⋯" is in a cell of its own, in the table.
  await expectCut(page, rowOf(page, BIA), BIA, 'name');
  await expectCut(page, rowOf(page, LONG_EMAIL), LONG_EMAIL, 'email');

  await page.setViewportSize({ width: 390, height: 844 });
  for (const [email, long] of [
    [BIA, 'name'],
    [LONG_EMAIL, 'email'],
  ] as const) {
    const item = main(page)
      .getByRole('listitem')
      .filter({ hasText: email, visible: true });
    await expectCut(page, item, email, long);
  }
});
