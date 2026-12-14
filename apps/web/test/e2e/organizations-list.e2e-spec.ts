import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  createOrganization,
  header,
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

const NONE = 'Você não é membro de nenhuma organização.';

const items = (page: Page) => main(page).getByRole('listitem');
const item = (page: Page, name: string) =>
  items(page).filter({
    has: page.getByRole('link', { name, exact: true }),
  });
const nextPage = (page: Page) =>
  main(page).getByRole('link', { name: 'Próxima página' });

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

test.describe('the list of the organizations', () => {
  test('CA-01: the header links to the organizations', async ({ page }) => {
    await signIn(page);

    await page.goto('/');

    await expect(
      header(page).getByRole('link', { name: 'Organizações' }),
    ).toHaveAttribute('href', '/organizations');
  });

  test('CA-02: lists the organizations with the role', async ({ page }) => {
    const globex = await createOrganization('Globex', [
      { email: ANA, role: 'member' },
    ]);
    await signIn(page);

    await page.goto('/organizations');

    await expect(
      main(page).getByRole('heading', { name: 'Organizações' }),
    ).toBeVisible();
    await expect(items(page)).toHaveCount(2);
    await expect(item(page, 'Acme')).toContainText('proprietário');
    await expect(item(page, 'Globex')).toContainText('membro');
    await expect(
      main(page).getByRole('link', { name: 'Acme', exact: true }),
    ).toHaveAttribute('href', `/organizations/${FAKE_ORGANIZATION.id}`);
    await expect(
      main(page).getByRole('link', { name: 'Globex', exact: true }),
    ).toHaveAttribute('href', `/organizations/${globex}`);
    await expect(nextPage(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-03: pages the organizations', async ({ page }) => {
    // With Acme, 21: the 20th is the 19th created.
    const ids = await joinOrganizations(20);
    await signIn(page);

    await page.goto('/organizations');

    await expect(items(page)).toHaveCount(20);
    await expect(nextPage(page)).toHaveAttribute(
      'href',
      `/organizations?cursor=${ids[18]}`,
    );

    await nextPage(page).click();

    await expect(page).toHaveURL(`/organizations?cursor=${ids[18]}`);
    await expect(items(page)).toHaveCount(1);
    await expect(item(page, 'Organização 20')).toContainText('membro');
    await expect(nextPage(page)).toHaveCount(0);
  });

  test('CA-04: tells when there is no organization', async ({ page }) => {
    // The plain sign-up of the fake API makes no organization.
    await signUp(page);

    await page.goto('/organizations');

    await expect(main(page)).toContainText(NONE);
    await expect(items(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('tells when the organizations could not be loaded', async ({ page }) => {
    await signIn(page);

    // The API refuses a cursor that is not the id of an organization.
    await page.goto('/organizations?cursor=not-an-id');

    await expect(main(page)).toContainText(
      'Não foi possível carregar as organizações.',
    );
    expect(await violationsOf(page)).toEqual([]);
  });

  test('without a session, goes to the login', async ({ page }) => {
    await page.goto('/organizations');

    await expect(page).toHaveURL('/login?next=%2Forganizations');
  });
});
