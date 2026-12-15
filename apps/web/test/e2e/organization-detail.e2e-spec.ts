import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION, memberCursor } from '../fake-api';
import {
  ANA,
  BIA,
  createOrganization,
  endSessions,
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

const detailPath = (organizationId: string) =>
  `/organizations/${organizationId}`;

/** The section of the members, of the page in sight. */
const membersSection = (page: Page) =>
  page.getByRole('region', { name: 'Membros' }).filter({ visible: true });
const memberRows = (page: Page) => membersSection(page).getByRole('listitem');
const memberRow = (page: Page, email: string) =>
  memberRows(page).filter({ hasText: email });
const moreMembers = (page: Page) =>
  page.getByRole('link', { name: 'Mais membros' }).filter({ visible: true });

test('CA-05: shows the organization and the role', async ({ page }) => {
  await signIn(page, ANA);

  await page.goto(detailPath(FAKE_ORGANIZATION.id));

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Acme');
  await expect(visibleText(page, 'Seu papel: proprietário')).toBeVisible();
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
    await page.goto(detailPath(id));

    await expect(
      page.getByRole('heading', { level: 1, name: NOT_FOUND }),
    ).toBeVisible();
    // Next.js may put it twice: in the head and in the streamed part.
    await expect(
      page.locator('meta[name="robots"][content*="noindex"]').first(),
    ).toBeAttached();
    texts.push(await main(page).innerText());
  }
  expect(new Set(texts).size).toBe(1);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-07: lists the members', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner', joinedAt: '2026-12-01T12:00:00.000Z' },
    { email: BIA, role: 'member' },
  ]);
  await signIn(page, ANA);

  await page.goto(detailPath(acme));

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

  await page.goto(detailPath(acme));

  await expect(memberRows(page)).toHaveCount(20);
  await expect(moreMembers(page)).toHaveAttribute(
    'href',
    `${detailPath(acme)}?membersCursor=${memberCursor(members[19])}`,
  );
  await moreMembers(page).click();

  await expect(page).toHaveURL(/\?membersCursor=/);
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

test('with a session the API refused, goes to the login', async ({ page }) => {
  await signIn(page, ANA);
  await endSessions();

  await page.goto(detailPath(FAKE_ORGANIZATION.id));

  await expect(page).toHaveURL(
    `/login?next=${encodeURIComponent(detailPath(FAKE_ORGANIZATION.id))}`,
  );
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
