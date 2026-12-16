import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  CARLA,
  createOrganization,
  EDU,
  main,
  resetAuth,
  setApiState,
  signIn,
  signUp,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const NONE = 'Você não participa de nenhuma organização';

const table = (page: Page) => main(page).getByRole('table');
// The rows of the organizations, without the one of the headers.
const rows = (page: Page) => table(page).locator('tbody tr');
/** The row of the organization of `name`, in the table. */
const rowOf = (page: Page, name: string) =>
  rows(page).filter({
    has: page.getByRole('link', { name, exact: true }),
  });
/** The item of the organization of `name`, in the list of the phone. */
const itemOf = (page: Page, name: string) =>
  main(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('link', { name, exact: true }) });
/** The names of the organizations in the table, in order. */
const names = (page: Page) => rows(page).getByRole('link');
const loadMore = (page: Page) =>
  main(page).getByRole('button', { name: 'Carregar mais' });
const createLink = (page: Page) =>
  main(page).getByRole('link', { name: 'Criar organização' });

/** Creates `count` organizations of which ana is a member; their ids, in order. */
async function joinOrganizations(count: number): Promise<string[]> {
  const ids: string[] = [];
  for (let index = 1; index <= count; index += 1) {
    ids.push(
      await createOrganization(`Organização ${index}`, [
        { email: ANA, role: 'member' },
      ]),
    );
  }
  return ids;
}

/** Acme with 3 members: ana, its owner, bia and edu. */
async function growAcme(): Promise<void> {
  await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
  await addMember(FAKE_ORGANIZATION.id, EDU, 'admin');
}

test.describe('the list of the organizations', () => {
  test('CA-30: the table shows the role, the members and the active organization', async ({
    page,
  }) => {
    await growAcme();
    await createOrganization('Beta', [
      { email: CARLA, role: 'owner' },
      { email: ANA, role: 'member' },
    ]);
    await page.setViewportSize({ width: 1440, height: 900 });
    // The oldest, Acme, is the one chosen: the active one.
    await signIn(page);

    await page.goto('/organizations');

    await expect(table(page).getByRole('columnheader')).toHaveText([
      'Organização',
      'Seu papel',
      'Membros',
    ]);
    await expect(rows(page)).toHaveCount(2);
    await expect(rowOf(page, 'Acme').getByRole('cell')).toHaveText([
      /Acme\s*Ativa$/,
      'Proprietário',
      '3',
    ]);
    await expect(rowOf(page, 'Beta').getByRole('cell')).toHaveText([
      /Beta$/,
      'Membro',
      '2',
    ]);
    await expect(rowOf(page, 'Beta')).not.toContainText('Ativa');
  });

  test('CA-02: lists the organizations, each a link to its page', async ({
    page,
  }) => {
    const globex = await createOrganization('Globex', [
      { email: ANA, role: 'member' },
    ]);
    await signIn(page);

    await page.goto('/organizations');

    await expect(
      main(page).getByRole('heading', { name: 'Organizações' }),
    ).toBeVisible();
    await expect(createLink(page)).toHaveAttribute(
      'href',
      '/organizations/new',
    );
    await expect(names(page)).toHaveText(['Acme', 'Globex']);
    await expect(
      main(page).getByRole('link', { name: 'Acme', exact: true }),
    ).toHaveAttribute('href', `/organizations/${FAKE_ORGANIZATION.id}`);
    await expect(
      main(page).getByRole('link', { name: 'Globex', exact: true }),
    ).toHaveAttribute('href', `/organizations/${globex}`);
    await expect(loadMore(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  // Also CA-04 of the spec that created the page.
  test('CA-31: without any organization, invites to create one', async ({
    page,
  }) => {
    // The plain sign-up of the fake API makes no organization.
    await signUp(page);

    await page.goto('/organizations');

    await expect(main(page)).toContainText(NONE);
    await expect(main(page)).toContainText(
      'Crie uma organização para dividir as tarefas com outras pessoas.',
    );
    expect(await violationsOf(page)).toEqual([]);
    await expect(table(page)).toHaveCount(0);
    // Only the one of the empty list: the title has none.
    await expect(createLink(page)).toHaveCount(1);

    await createLink(page).click();

    await expect(page).toHaveURL('/organizations/new');
  });

  test('CA-03: "Carregar mais" adds the next organizations below, without the cursor in the URL', async ({
    page,
  }) => {
    // With Acme, 21.
    await joinOrganizations(20);
    await signIn(page);
    await page.goto('/organizations');
    await expect(rows(page)).toHaveCount(20);

    await loadMore(page).click();

    await expect(rows(page)).toHaveCount(21);
    const shown = await names(page).allTextContents();
    expect(new Set(shown).size).toBe(21);
    expect(shown.at(-1)).toBe('Organização 20');
    await expect(rowOf(page, 'Organização 20')).toContainText('Membro');
    await expect(loadMore(page)).toHaveCount(0);
    await expect(page).toHaveURL('/organizations');
  });

  test('a cursor in the URL, of an old link, opens the first 20 organizations', async ({
    page,
  }) => {
    const ids = await joinOrganizations(20);
    await signIn(page);

    await page.goto(`/organizations?cursor=${ids[18]}`);

    await expect(rows(page)).toHaveCount(20);
    await expect(names(page).first()).toHaveText('Acme');
    await expect(rowOf(page, 'Organização 20')).toHaveCount(0);
    await expect(loadMore(page)).toBeVisible();
  });

  test('on a phone, each organization takes two lines, without a table', async ({
    page,
  }) => {
    await growAcme();
    await createOrganization('Beta', [{ email: ANA, role: 'admin' }]);
    await signIn(page);
    // After the login: on a phone, the menu with the account is closed.
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto('/organizations');

    await expect(table(page)).toBeHidden();
    await expect(itemOf(page, 'Acme')).toContainText('Ativa');
    await expect(itemOf(page, 'Acme')).toContainText('Proprietário');
    await expect(itemOf(page, 'Acme')).toContainText('3 membros');
    await expect(itemOf(page, 'Beta')).toContainText('Administrador');
    await expect(itemOf(page, 'Beta')).toContainText('1 membro');
    await expect(itemOf(page, 'Beta')).not.toContainText('Ativa');
  });

  test('tells the organization deleted, above the list', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);

    await page.goto('/organizations?notice=organization-deleted&name=Globex');

    await expect(main(page).getByRole('status')).toHaveText(
      'Globex foi excluída',
    );
    await expect(rows(page)).toHaveCount(1);
    expect(await violationsOf(page)).toEqual([]);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(itemOf(page, 'Acme')).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);
  });

  test('tells the organization left, above the list', async ({ page }) => {
    await signIn(page);

    await page.goto('/organizations?notice=left-organization&name=Globex');

    await expect(main(page).getByRole('status')).toHaveText(
      'Você saiu da Globex',
    );
  });

  test('tells when the organizations could not be loaded', async ({ page }) => {
    await signIn(page);
    await setApiState('offline');

    await page.goto('/organizations');

    await expect(main(page)).toContainText(
      'Não foi possível carregar as organizações. Tente de novo em instantes.',
    );
    await expect(table(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('without a session, goes to the login', async ({ page }) => {
    await page.goto('/organizations');

    await expect(page).toHaveURL('/login?next=%2Forganizations');
  });
});
