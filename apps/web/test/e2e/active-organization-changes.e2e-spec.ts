import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  createOrganization,
  dropMember,
  endSessions,
  field,
  fillLogin,
  header,
  invite,
  main,
  resetAuth,
  setApiState,
  signedOutView,
  signIn,
  signOut,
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
const ORGANIZATION_COOKIE = '__Host-Http-organization';

const organizationCookie = async (context: BrowserContext) =>
  (await context.cookies()).find(({ name }) => name === ORGANIZATION_COOKIE);

/** The name of the active organization, in the header. */
const activeOrganization = (page: Page) =>
  header(page).getByRole('button', { name: /^Organização ativa: / });
const chooser = (page: Page) =>
  page.getByRole('dialog', { name: 'Escolha a organização' });

/** Makes ana, the owner of Acme, a member of a new organization too; its id. */
const join = (name: string) =>
  createOrganization(name, [{ email: ANA, role: 'member' }]);

/**
 * Signs ana in and chooses `name` in the dialog: `signIn()`, of the
 * support, would choose the first organization by itself.
 */
async function signInChoosing(page: Page, name: string) {
  await page.goto('/login');
  await fillLogin(page, ANA);
  await chooser(page).getByRole('button', { name }).click();
  await expect(activeOrganization(page)).toHaveAccessibleName(
    `Organização ativa: ${name}`,
  );
}

test.describe('the active organization follows what changes', () => {
  test('CA-04: a new login asks for the organization again', async ({
    page,
  }) => {
    await join('Globex');
    await signInChoosing(page, 'Globex');
    await signOut(page);
    await expect(signedOutView(page)).toBeVisible();

    await page.goto('/login');
    await fillLogin(page, ANA);

    await expect(chooser(page)).toBeVisible();
    await expect(activeOrganization(page)).toHaveCount(0);
  });

  test('a login after a session that ended elsewhere asks for the organization again', async ({
    page,
    context,
  }) => {
    await join('Globex');
    await signInChoosing(page, 'Globex');

    // No logout: the cookie of the organization is still in the browser.
    await endSessions();
    await page.goto('/account');
    await expect(page).toHaveURL(/\/login\?/);
    expect(await organizationCookie(context)).toBeDefined();
    await fillLogin(page, ANA);

    await expect(chooser(page)).toBeVisible();
    await expect(activeOrganization(page)).toHaveCount(0);
    expect(await organizationCookie(context)).toBeUndefined();
  });

  test('CA-08: creating an organization makes it the active one', async ({
    page,
  }) => {
    await signIn(page);
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Acme',
    );

    await page.goto('/organizations/new');
    await field(page, 'Nome').fill('Initech');
    await main(page)
      .getByRole('button', { name: 'Criar', exact: true })
      .filter({ visible: true })
      .click();

    await expect(page.getByRole('status')).toHaveText(
      'Organização Initech criada',
    );
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Initech',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-09: accepting an invitation makes its organization the active one', async ({
    page,
  }) => {
    const globex = await createOrganization('Globex', [
      { email: BIA, role: 'owner' },
    ]);
    const link = await invite(ANA, { organizationId: globex });
    await signIn(page);
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Acme',
    );

    await page.goto(link);
    await page.getByRole('button', { name: 'Aceitar convite' }).click();

    await expect(page).toHaveURL(/\/account\?notice=invitation-accepted/);
    await expect(visibleText(page, 'Você entrou na Globex')).toBeVisible();
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Globex',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('CA-10: leaving the active organization makes the one left the active one', async ({
    page,
    context,
  }) => {
    const globex = await join('Globex');
    // The last owner cannot leave.
    await addMember(ACME, BIA, 'owner');
    await signInChoosing(page, 'Acme');
    expect((await organizationCookie(context))?.value).toBe(ACME);

    await page.goto(`/organizations/${ACME}/danger`);
    const leave = page
      .getByRole('region', { name: 'Sair da organização' })
      .filter({ visible: true });
    await leave.getByRole('link', { name: 'Sair da organização' }).click();
    await leave.getByRole('button', { name: 'Sair' }).click();

    await expect(main(page).getByRole('status')).toHaveText(
      'Você saiu da Acme',
    );
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Globex',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await organizationCookie(context))?.value).toBe(globex);
  });

  test('CA-11: removed from the active organization, with several left, has to choose one', async ({
    page,
  }) => {
    await join('Globex');
    await join('Initech');
    await signInChoosing(page, 'Acme');

    // As another account would: no action of this one sees it.
    await dropMember(ACME, ANA);
    await page.goto('/tasks');

    await expect(chooser(page)).toBeVisible();
    await expect(chooser(page).getByRole('button')).toHaveText([
      'Globex',
      'Initech',
    ]);
    await expect(activeOrganization(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);
  });
});
