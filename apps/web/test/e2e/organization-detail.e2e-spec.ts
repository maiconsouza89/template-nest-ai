import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION, memberCursor } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  createOrganization,
  endSessions,
  fillLogin,
  main,
  membersOf,
  resetAuth,
  setApiState,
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

const NOT_FOUND = 'Organização não encontrada';
const ENABLE_JAVASCRIPT =
  'Para gerenciar a organização, ligue o JavaScript do navegador.';

const detailPath = (organizationId: string, tab = '') =>
  `/organizations/${organizationId}${tab && `/${tab}`}`;

/** The section of the members, of the page in sight. */
const membersSection = (page: Page) =>
  page.getByRole('region', { name: 'Membros' }).filter({ visible: true });
const memberRows = (page: Page) => membersSection(page).getByRole('listitem');
const memberRow = (page: Page, email: string) =>
  memberRows(page).filter({ hasText: email });
const moreMembers = (page: Page) =>
  page.getByRole('link', { name: 'Mais membros' }).filter({ visible: true });

/** The tabs of the area, of the page in sight. */
const tabs = (page: Page) =>
  page
    .getByRole('navigation', { name: 'Seções da organização' })
    .filter({ visible: true });
const tabLinks = (page: Page) => tabs(page).getByRole('link');
const currentTab = (page: Page) => tabs(page).locator('[aria-current="page"]');
const title = (page: Page) =>
  main(page).getByRole('heading', { level: 1 }).filter({ visible: true });

/** Signs ana in without JavaScript: `signIn()` waits on what needs it. */
async function signInWithoutJavaScript(page: Page) {
  await page.goto('/login');
  await fillLogin(page, ANA);
  await expect(page).toHaveURL('/account');
}

// Duda, of the scenarios, is bia here: the fake API only signs in ana and
// bia.
/** Acme with ana as its owner and bia as a member. */
const acmeWithAMember = () =>
  createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: BIA, role: 'member' },
  ]);

test('CA-12: the tabs by role', async ({ page }) => {
  const acme = await acmeWithAMember();
  await signIn(page, ANA);

  await page.goto(detailPath(acme));

  await expect(tabLinks(page)).toHaveText([
    'Geral',
    'Membros',
    'Convites',
    'Zona de perigo',
  ]);
  await expect(currentTab(page)).toHaveText('Geral');
  expect(await violationsOf(page)).toEqual([]);

  await page.context().clearCookies();
  await signIn(page, BIA);
  await page.goto(detailPath(acme));

  await expect(tabLinks(page)).toHaveText([
    'Geral',
    'Membros',
    'Zona de perigo',
  ]);
  await expect(currentTab(page)).toHaveText('Geral');

  await page.goto(detailPath(acme, 'invitations'));

  await expect(
    main(page).getByRole('heading', { level: 1, name: NOT_FOUND }),
  ).toBeVisible();
  await expect(main(page).getByText('Acme', { exact: true })).toHaveCount(0);
  await expect(tabs(page)).toHaveCount(0);
});

test('CA-14: the tab General for a member', async ({ page }) => {
  const acme = await acmeWithAMember();
  await signIn(page, BIA);

  await page.goto(detailPath(acme));

  await expect(title(page)).toHaveText('Acme');
  // The title, and the name as text.
  await expect(
    main(page).getByText('Acme', { exact: true }).filter({ visible: true }),
  ).toHaveCount(2);
  await expect(main(page).getByRole('textbox')).toHaveCount(0);
  await expect(main(page).getByRole('button', { name: 'Salvar' })).toHaveCount(
    0,
  );
  // The date of the fake API: 2026-12-01.
  await expect(visibleText(page, 'Criada em 01/12/2026')).toBeVisible();
  await expect(visibleText(page, 'Membro')).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);
});

test('shows the organization and the role', async ({ page }) => {
  await signIn(page, ANA);

  await page.goto(detailPath(FAKE_ORGANIZATION.id));

  await expect(title(page)).toHaveText('Acme');
  await expect(visibleText(page, 'Proprietário')).toBeVisible();
});

test('a click on a tab opens its page and marks it', async ({ page }) => {
  await signIn(page, ANA);
  await page.goto(detailPath(FAKE_ORGANIZATION.id));

  for (const [name, tab] of [
    ['Membros', 'members'],
    ['Convites', 'invitations'],
    ['Zona de perigo', 'danger'],
    ['Geral', ''],
  ] as const) {
    await tabLinks(page).filter({ hasText: name }).click();

    await expect(page).toHaveURL(detailPath(FAKE_ORGANIZATION.id, tab));
    await expect(currentTab(page)).toHaveText(name);
  }
  await expect(title(page)).toHaveText('Acme');
});

test('CA-06: does not tell whether the organization exists', async ({
  page,
}) => {
  const globex = await createOrganization('Globex', [
    { email: ANA, role: 'owner' },
  ]);
  await signIn(page, BIA);

  const texts: string[] = [];
  for (const id of [globex, '0198c0de-0000-7000-8000-0000000000ff', 'abc']) {
    for (const tab of ['', 'members', 'invitations', 'danger']) {
      await page.goto(detailPath(id, tab));

      await expect(
        page.getByRole('heading', { level: 1, name: NOT_FOUND }),
      ).toBeVisible();
      await expect(tabs(page)).toHaveCount(0);
      // Next.js may put it twice: in the head and in the streamed part.
      await expect(
        page.locator('meta[name="robots"][content*="noindex"]').first(),
      ).toBeAttached();
      texts.push(await main(page).innerText());
    }
  }
  expect(new Set(texts).size).toBe(1);
  await expect(
    main(page).getByRole('link', { name: 'Ver suas organizações' }),
  ).toHaveAttribute('href', '/organizations');
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-07: lists the members', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner', joinedAt: '2026-12-01T12:00:00.000Z' },
    { email: BIA, role: 'member' },
  ]);
  await signIn(page, ANA);

  await page.goto(detailPath(acme, 'members'));

  await expect(memberRows(page)).toHaveCount(2);
  await expect(memberRow(page, ANA)).toContainText('proprietário');
  await expect(memberRow(page, ANA)).toContainText('01/12/2026');
  await expect(memberRow(page, BIA)).toContainText('membro');
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-08: pages the members', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    ...Array.from({ length: 20 }, (_, index) => ({
      email: `membro-${String(index + 1).padStart(2, '0')}@example.com`,
      role: 'member' as const,
    })),
  ]);
  const members = await membersOf(acme);
  expect(members).toHaveLength(21);
  await signIn(page, ANA);

  await page.goto(detailPath(acme, 'members'));

  await expect(memberRows(page)).toHaveCount(20);
  await expect(moreMembers(page)).toHaveAttribute(
    'href',
    `${detailPath(acme, 'members')}?membersCursor=${memberCursor(members[19])}`,
  );
  await moreMembers(page).click();

  await expect(page).toHaveURL(/\/members\?membersCursor=/);
  await expect(memberRows(page)).toHaveCount(1);
  await expect(memberRows(page)).toContainText(members[20].email);
  await expect(moreMembers(page)).toHaveCount(0);
});

test('without a session, goes to the login', async ({ page }) => {
  await page.goto(detailPath(FAKE_ORGANIZATION.id));

  await expect(page).toHaveURL(
    `/login?next=${encodeURIComponent(detailPath(FAKE_ORGANIZATION.id))}`,
  );
});

test('with a session the API refused, goes to the login, back to the tab', async ({
  page,
}) => {
  const members = detailPath(FAKE_ORGANIZATION.id, 'members');
  await signIn(page, ANA);
  await endSessions();

  await page.goto(members);

  await expect(page).toHaveURL(`/login?next=${encodeURIComponent(members)}`);
});

test('tells when the API does not answer', async ({ page }) => {
  await signIn(page, ANA);
  await setApiState('offline');

  await page.goto(detailPath(FAKE_ORGANIZATION.id));

  await expect(
    visibleText(
      page,
      'Não foi possível carregar a organização. Tente de novo em instantes.',
    ),
  ).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-32: the area without JavaScript', async ({ page }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await signInWithoutJavaScript(page);

    await page.goto(detailPath(FAKE_ORGANIZATION.id, 'members'));

    // No axe here: it runs as a script in the page.
    await expect(title(page)).toHaveText('Acme');
    await expect(memberRow(page, ANA)).toBeVisible();
    await expect(memberRow(page, BIA)).toBeVisible();
    await expect(visibleText(page, ENABLE_JAVASCRIPT)).toBeVisible();
  });

  test('the tab General does not ask for JavaScript', async ({ page }) => {
    await signInWithoutJavaScript(page);

    await page.goto(detailPath(FAKE_ORGANIZATION.id));

    await expect(title(page)).toHaveText('Acme');
    await expect(visibleText(page, ENABLE_JAVASCRIPT)).toHaveCount(0);
  });
});
