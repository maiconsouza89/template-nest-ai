import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import {
  ANA,
  createOrganization,
  dropMember,
  fillLogin,
  header,
  main,
  mainNav,
  resetAuth,
  setApiState,
  signedOutView,
  signIn,
  signOut,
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

const ORGANIZATION_COOKIE = '__Host-Http-organization';
const WEEK = 7 * 24 * 60 * 60;

const organizationCookie = async (context: BrowserContext) =>
  (await context.cookies()).find(({ name }) => name === ORGANIZATION_COOKIE);

/** The name of the active organization, in the header. */
const activeOrganization = (page: Page) =>
  header(page).getByRole('button', { name: /^Organização ativa: / });
const chooser = (page: Page) =>
  page.getByRole('dialog', { name: 'Escolha a organização' });
const tasksLink = (page: Page) =>
  mainNav(page).getByRole('link', { name: 'Tarefas' });

/** Makes ana, the owner of Acme, a member of a new Globex too; its id. */
const joinGlobex = () =>
  createOrganization('Globex', [{ email: ANA, role: 'member' }]);

/**
 * Signs ana in, up to the dialog: while it is open, the rest of the page,
 * the header included, is hidden from the roles `signIn()` waits for.
 */
async function signInToChooser(page: Page) {
  await page.goto('/login');
  await fillLogin(page, ANA);
  await expect(chooser(page)).toBeVisible();
}

test.describe('the active organization', () => {
  test('CA-01: with one organization, it is the active one after the login', async ({
    page,
  }) => {
    await signIn(page);

    await expect(
      header(page).getByRole('button', { name: 'Organização ativa: Acme' }),
    ).toContainText('Acme');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // The page of the account, streamed after the header.
    await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-02: with several organizations, the login opens the dialog to choose one', async ({
    page,
    context,
  }) => {
    const globex = await joinGlobex();

    await signInToChooser(page);

    await expect(chooser(page).getByRole('button')).toHaveText([
      'Acme',
      'Globex',
    ]);
    await expect(activeOrganization(page)).toHaveCount(0);

    await chooser(page).getByRole('button', { name: 'Globex' }).click();

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(
      header(page).getByRole('button', { name: 'Organização ativa: Globex' }),
    ).toContainText('Globex');
    const cookie = await organizationCookie(context);
    expect(cookie).toMatchObject({
      value: globex,
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
    });
    const now = Date.now() / 1000;
    expect(cookie?.expires).toBeGreaterThan(now + WEEK - 60);
    expect(cookie?.expires).toBeLessThan(now + WEEK + 60);

    // The choice goes on in the next pages.
    await page.goto('/organizations');
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Globex',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('CA-03: the dialog does not close without a choice', async ({
    page,
  }) => {
    await joinGlobex();
    await signInToChooser(page);

    await page.keyboard.press('Escape');
    await expect(chooser(page)).toBeVisible();

    // Outside the popup, on the backdrop.
    await page.mouse.click(5, 5);
    await expect(chooser(page)).toBeVisible();

    // No button to close it: only the ones of the organizations.
    await expect(chooser(page).getByRole('button')).toHaveText([
      'Acme',
      'Globex',
    ]);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-05: with no organization, the header shows none and no dialog opens', async ({
    page,
  }) => {
    // The plain sign-up of the fake API makes no organization.
    await signUp(page);

    await expect(tasksLink(page)).toBeVisible();
    // The switcher says there is none: no organization is the active one.
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Sem organização',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('CA-12: the header links to the tasks, only with a session', async ({
    page,
  }) => {
    await signIn(page);

    for (const path of ['/', '/organizations', '/account']) {
      await page.goto(path);
      await expect(tasksLink(page)).toHaveAttribute('href', '/tasks');
    }
    // Between the home and the organization.
    await expect(mainNav(page).getByRole('link')).toHaveText([
      'Início',
      'Tarefas',
      'Organização',
    ]);

    await signOut(page);

    await expect(signedOutView(page)).toBeVisible();
    await expect(activeOrganization(page)).toHaveCount(0);
    // The tasks are closed again: their page sends to the login.
    await page.goto('/tasks');
    await expect(page).toHaveURL('/login?next=%2Ftasks');
    await expect(tasksLink(page)).toHaveCount(0);
  });

  test('the organization of the cookie the account is no longer a member of is not the active one', async ({
    page,
  }) => {
    const globex = await joinGlobex();
    await createOrganization('Initech', [{ email: ANA, role: 'member' }]);
    await signInToChooser(page);
    await chooser(page).getByRole('button', { name: 'Globex' }).click();
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Globex',
    );

    // As another account would: no action of this one sees it.
    await dropMember(globex, ANA);
    await page.goto('/account');

    await expect(chooser(page).getByRole('button')).toHaveText([
      'Acme',
      'Initech',
    ]);
    await expect(activeOrganization(page)).toHaveCount(0);
  });

  test('signing out drops the cookie of the active organization', async ({
    page,
    context,
  }) => {
    await joinGlobex();
    await signInToChooser(page);
    await chooser(page).getByRole('button', { name: 'Globex' }).click();
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Globex',
    );

    await signOut(page);

    await expect(signedOutView(page)).toBeVisible();
    expect(await organizationCookie(context)).toBeUndefined();
  });

  test('with the API down, the header shows no organization and no dialog', async ({
    page,
  }) => {
    await signIn(page);
    await setApiState('offline');

    await page.goto('/');

    await expect(tasksLink(page)).toBeVisible();
    await expect(activeOrganization(page)).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
