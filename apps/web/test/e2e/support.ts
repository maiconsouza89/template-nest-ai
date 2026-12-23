import AxeBuilder from '@axe-core/playwright';
import {
  type BrowserContext,
  expect,
  type Locator,
  type Page,
} from '@playwright/test';
import type { components } from '../../src/lib/api/schema';
import {
  FAKE_ACCOUNTS,
  FAKE_API_SESSION_COOKIE,
  FAKE_ORGANIZATION,
  FAKE_SESSION_MAX_AGE,
  type FakeApiState,
  type FakeAuthReport,
  type FakeEmail,
  type FakeMember,
  type FakeSessionAgent,
  type FakeTask,
} from '../fake-api';

type Member = components['schemas']['MemberResponse'];
type Invitation = components['schemas']['InvitationResponse'];
type Organization = components['schemas']['OrganizationResponse'];

// The cookies of `src/lib/session/cookie.ts`, which is `server-only` and
// cannot be imported here. The test of the shortcut, CA-06 of
// `sign-in-shortcut.e2e-spec.ts`, fails when they differ.
export const SESSION_COOKIE = '__Host-Http-session';
export const ORGANIZATION_COOKIE = '__Host-Http-organization';
export const ANA = 'ana@example.com';
export const BIA = 'bia@example.com';

// The account the tests of the sign-up create.
export const CARLA = 'carla@example.com';
export const CARLA_PASSWORD = 'senha-da-carla-123';

// Invited with no account: the tests of the sign-up from an invitation.
export const EDU = 'edu@example.com';
export const EDU_PASSWORD = 'senha-do-edu-123';

const PASSWORDS: Record<string, string> = {
  ...FAKE_ACCOUNTS,
  [CARLA]: CARLA_PASSWORD,
  [EDU]: EDU_PASSWORD,
};

/** What drives the fake API from a test: the routes under `/__`. */
async function fakeApi(path: string, method: string, body?: unknown) {
  const response = await fetch(`${process.env.FAKE_API_URL}${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  expect(response.ok).toBe(true);
  return response;
}

export async function setApiState(state: FakeApiState): Promise<void> {
  await fakeApi('/__state', 'POST', { state });
}

/**
 * Forgets the sessions, the emails, the requests and the accounts created
 * by the tests before.
 */
export async function resetAuth(): Promise<void> {
  await fakeApi('/__auth', 'DELETE');
}

/** Makes the API answer the next login with the 429 of its limit. */
export async function refuseNextLogin(): Promise<void> {
  await fakeApi('/__auth', 'POST', { refuseNextLogin: true });
}

/** Ends every session in the API, as a password reset on another device does. */
export async function endSessions(): Promise<void> {
  await fakeApi('/__auth/revoke', 'POST');
}

/** The sessions, the emails sent and the requests the fake API received. */
export async function readAuth(): Promise<FakeAuthReport> {
  return (await fakeApi('/__auth', 'GET')).json() as Promise<FakeAuthReport>;
}

// With Cache Components, the previous page stays hidden in the DOM after a
// navigation in the browser: only match what is visible.
export const visibleText = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).filter({ visible: true });

// The sidebar of the shell: the active organization at the top, the
// account at the bottom. `header` is the name the tests had for it. By its
// role: while the dialog that asks for the active organization is open,
// the shell is hidden from the roles and this finds nothing, which is what
// `signInWithForm()` waits on.
export const sidebar = (page: Page) =>
  page.getByRole('complementary', { name: 'Menu lateral' });
export const header = sidebar;
export const mainNav = (page: Page) =>
  page.getByRole('navigation', { name: 'Navegação principal' });
export const main = (page: Page) => page.getByRole('main');

/**
 * What axe finds wrong in the page, for the tests of accessibility. After a
 * navigation in the browser, Next streams the `<title>` in a boundary of its
 * own, which may show after the content of the page: waits for it, and a
 * page with no title still fails here. Also waits for the page to be still: a
 * panel or a menu fades in, and axe would read its colors halfway.
 */
export async function violationsOf(page: Page) {
  await expect(page).toHaveTitle(/\S/);
  await animationsEnd(page);
  return (await new AxeBuilder({ page }).analyze()).violations;
}

// A field of the form in sight, by its label: the login and the sign-up
// forms share some. Not the region of a card of settings, named by its
// title, as "Nome".
export const field = (page: Page, label: string) =>
  page
    .getByLabel(label, { exact: true })
    .and(page.locator(':not(section)'))
    .filter({ visible: true });
export const email = (page: Page) => field(page, 'Email');
export const password = (page: Page) => field(page, 'Senha');
export const submit = (page: Page) =>
  page.getByRole('button', { name: 'Entrar' });

/** Signs out through the page: the "Sair" of the account menu. */
export async function signOut(page: Page) {
  await accountMenu(page).click();
  await page.getByRole('menuitem', { name: 'Sair' }).click();
}

/**
 * What the page shows to whom has no session: the "Entrar" link of the
 * account menu, or the button of the login form.
 */
export const signedOutView = (page: Page) =>
  page.getByRole('link', { name: 'Entrar' }).or(submit(page));

/** Fills the login form of the page the browser is on, and submits it. */
export async function fillLogin(
  page: Page,
  account: string,
  secret: string = PASSWORDS[account],
) {
  await email(page).fill(account);
  await password(page).fill(secret);
  await submit(page).click();
}

/**
 * Signs in through the form, from the page the browser is on or `/login`:
 * for the tests of the login, of the session and of the choice of the active
 * organization; the others use `signIn()`. An account of several
 * organizations gets the dialog that asks for the active one, over every
 * page: it chooses the first, the oldest.
 */
export async function signInWithForm(page: Page, account: string = ANA) {
  if (!new URL(page.url(), 'http://x').pathname.startsWith('/login')) {
    await page.goto('/login');
  }
  const memberships = await membershipsOf(account);
  await fillLogin(page, account);
  if (memberships.length > 1) {
    await page
      .getByRole('dialog', { name: 'Escolha a organização' })
      .getByRole('button')
      .first()
      .click();
  }
  await expect(header(page)).toContainText(account);
}

/** The organizations `account` is a member of, the oldest first. */
const membershipsOf = async (account: string) =>
  (await readAuth()).memberships.filter(({ email }) => email === account);

/**
 * Signs in without the form: opens the session in the fake API and gives the
 * browser the cookies the form leaves, the one of the session and the one of
 * the active organization, the oldest of the account. Ends in `/account`, as
 * the form does. The session has no `User-Agent`: a test that reads it uses
 * `signInWithForm()`.
 */
export async function signIn(page: Page, account: string = ANA) {
  const [{ token }, [oldest]] = await Promise.all([
    openOtherSession(account),
    membershipsOf(account),
  ]);
  const cookies = [{ name: SESSION_COOKIE, value: token }];
  if (oldest) {
    cookies.push({ name: ORGANIZATION_COOKIE, value: oldest.organizationId });
  }
  await page.context().addCookies(
    cookies.map((cookie) => ({
      ...cookie,
      // Not `url`: Playwright takes `secure` from it, and `http:` has none.
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      secure: true,
      sameSite: 'Lax' as const,
      expires: Math.floor(Date.now() / 1000) + FAKE_SESSION_MAX_AGE,
    })),
  );
  await page.goto('/account');
  await expect(header(page)).toContainText(account);
  // The form left a page React had taken over, and this one was just loaded:
  // the button of the palette shows once it is, and a click works.
  await expect(
    sidebar(page).getByRole('button', { name: 'Buscar…' }),
  ).toBeVisible();
}

export const sessionCookie = async (context: BrowserContext) =>
  (await context.cookies()).find((cookie) => cookie.name === SESSION_COOKIE);

/** The requests the fake API received on `path`. */
export const requestsTo = async (path: string) =>
  (await readAuth()).requests.filter((request) => request.path === path);

/** The message under the field of `label`, of the form in sight. */
export const fieldError = (page: Page, label: string) =>
  page
    .getByRole('group')
    .filter({ has: page.getByLabel(label, { exact: true }), visible: true })
    .locator('[data-slot="field-error"]');

/** The `href` of a link of the alert to the field of `label`. */
export const fieldHref = async (page: Page, label: string) =>
  `#${await field(page, label).getAttribute('id')}`;

/** The emails of `kind` the fake API sent to `to`, oldest first. */
export const emailsTo = async (to: string, kind: FakeEmail['kind']) =>
  (await readAuth()).emails.filter(
    (sent) => sent.to === to && sent.kind === kind,
  );

/** The alert at the top of the form of the page. */
export const formAlert = (page: Page) =>
  page.locator('form [data-slot="alert"]').filter({ visible: true });

// The sign-up forms.
export const accountName = (page: Page) => field(page, 'Nome');
export const signUpSubmit = (page: Page) =>
  page.getByRole('main').getByRole('button', { name: 'Criar conta' });

/** Fills the sign-up form of the page the browser is on, and submits it. */
export async function fillSignUp(
  page: Page,
  { account = CARLA, secret = CARLA_PASSWORD, name = 'Carla Dias' } = {},
) {
  await accountName(page).fill(name);
  await email(page).fill(account);
  await password(page).fill(secret);
  await signUpSubmit(page).click();
}

/** Signs up through the form, which signs in: ends in the account page. */
export async function signUp(page: Page, account: string = CARLA) {
  await page.goto('/register');
  await fillSignUp(page, { account });
  await expect(header(page)).toContainText(account);
}

/** The page of the link of the last verification email sent to `to`. */
export async function verificationLink(to: string = CARLA): Promise<string> {
  const last = (await emailsTo(to, 'email-verification')).at(-1);
  if (!last) throw new Error(`No verification email was sent to ${to}.`);
  return `/verify-email?token=${last.token}`;
}

/**
 * Asks the fake API for a reset link to `to`, without the page: for the
 * tests of the page of the link.
 */
export async function requestResetLink(to: string = ANA): Promise<void> {
  const response = await fetch(
    `${process.env.FAKE_API_URL}/api/v1/auth/password/forgot`,
    { method: 'POST', body: JSON.stringify({ email: to }) },
  );
  expect(response.status).toBe(202);
}

/** The page of the link of the last reset email sent to `to`. */
export async function resetLink(to: string = ANA): Promise<string> {
  const last = (await emailsTo(to, 'password-reset')).at(-1);
  if (!last) throw new Error(`No reset email was sent to ${to}.`);
  return `/reset-password?token=${last.token}`;
}

/** What `invite()` may change of the invitation of ana to Acme as a member. */
export interface InviteOptions {
  organizationId?: string;
  role?: Invitation['role'];
  /** By default, one week after now. */
  expiresAt?: string;
  /** (07-web-pessoas) `null`: sent by an account that was deleted. */
  invitedBy?: null;
}

/**
 * Has ana, owner of Acme, invite `to` as a member, as the API does: an
 * invitation email with the token of the link. Returns the page of it.
 */
export async function invite(
  to: string = BIA,
  options: InviteOptions = {},
): Promise<string> {
  const response = await fakeApi('/__invitations', 'POST', {
    email: to,
    ...options,
  });
  const { token } = (await response.json()) as { token: string };
  return `/accept-invitation?token=${token}`;
}

/** Makes the email of the next invitation fail: the API answers 503. */
export async function failNextInvitation(): Promise<void> {
  await fakeApi('/__invitations/fail-next', 'POST');
}

/** The sign-up from the invitation of the page of its link. */
export const invitationRegisterPath = (link: string) =>
  `/register?invitation=${new URL(link, 'http://x').searchParams.get('token')}`;

/** Whether `account` signs in with its password: whether it exists. */
export async function hasAccount(account: string): Promise<boolean> {
  return (await loginToApi(account)).ok;
}

/** A login of `account` with its password, straight to the fake API. */
const loginToApi = (account: string) =>
  fetch(`${process.env.FAKE_API_URL}/api/v1/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ email: account, password: PASSWORDS[account] }),
  });

/** Cancels every invitation, as the owner of the organization would. */
export async function cancelInvitations(): Promise<void> {
  await fakeApi('/__invitations/cancel', 'POST');
}

/** Makes the email of the account of `to` not verified. */
export async function unverifyEmail(to: string): Promise<void> {
  await fakeApi('/__auth/unverify', 'POST', { email: to });
}

/** The emails of the accounts that are members of Acme, owner included. */
export const membersOfAcme = async () =>
  (await readAuth()).memberships
    .filter((member) => member.organizationId === FAKE_ORGANIZATION.id)
    .map((member) => member.email);

/**
 * Creates an organization with `members`, each from `joinedAt`, by default
 * 2026-12-01. Returns its id: they grow in the order of creation.
 */
export async function createOrganization(
  name: string,
  members: (Omit<FakeMember, 'joinedAt'> & { joinedAt?: string })[],
): Promise<string> {
  const response = await fakeApi('/__organizations', 'POST', {
    name,
    members,
  });
  return ((await response.json()) as { id: string }).id;
}

/**
 * The members of the organization of `organizationId`, all of them, in the
 * order of the API: what ana, a member of it, reads.
 */
export const membersOf = (organizationId: string) =>
  listAsAna<Member>(`/api/v1/organizations/${organizationId}/members`);

/**
 * The pending invitations of the organization of `organizationId`, all of
 * them, in the order of the API: what ana, its owner, reads.
 */
export const invitationsOf = (organizationId: string) =>
  listAsAna<Invitation>(`/api/v1/organizations/${organizationId}/invitations`);

/** The items of the list route of `path`, up to 100, read by ana. */
async function listAsAna<Item>(path: string): Promise<Item[]> {
  return ((await readAsAna(`${path}?limit=100`)) as { items: Item[] }).items;
}

/** The body of the route `path` of the API, read by ana. */
async function readAsAna(path: string): Promise<unknown> {
  const login = await loginToApi(ANA);
  expect(login.ok).toBe(true);
  // `__Host-sid=<token>`, the first pair of the `Set-Cookie`.
  const [cookie] = login.headers.get('set-cookie')!.split(';');
  const response = await fetch(`${process.env.FAKE_API_URL}${path}`, {
    headers: { cookie },
  });
  expect(response.ok).toBe(true);
  return response.json();
}

/**
 * (09-primeiros-passos) The organization of `organizationId`, as ana, a
 * member of it, reads it.
 */
export const readOrganization = async (organizationId: string) =>
  (await readAsAna(`/api/v1/organizations/${organizationId}`)) as Organization;

/** Makes the preview of an invitation answer the 429 of its limit. */
export async function limitInvitationPreviews(): Promise<void> {
  await fakeApi('/__invitations/limit', 'POST');
}

/** Makes the preview of an invitation answer 503, or answer again. */
export async function makeInvitationPreviewsUnavailable(
  unavailable: boolean,
): Promise<void> {
  await fakeApi('/__invitations/unavailable', unavailable ? 'POST' : 'DELETE');
}

/** Makes `email` a member of the organization of `organizationId`, as `role`. */
export async function addMember(
  organizationId: string,
  email: string,
  role: FakeMember['role'],
): Promise<void> {
  await fakeApi(`/__organizations/${organizationId}/members`, 'POST', {
    email,
    role,
  });
}

/**
 * Makes the member of `email` of the organization of `organizationId`
 * `role`, as another page would: what the page in sight does not know.
 */
export async function setMemberRole(
  organizationId: string,
  email: string,
  role: FakeMember['role'],
): Promise<void> {
  await fakeApi(`/__organizations/${organizationId}/members`, 'PATCH', {
    email,
    role,
  });
}

/**
 * Takes the member of `email` out of the organization of `organizationId`,
 * as another page would: what the page in sight does not know.
 */
export async function dropMember(
  organizationId: string,
  email: string,
): Promise<void> {
  await fakeApi(`/__organizations/${organizationId}/members`, 'DELETE', {
    email,
  });
}

/** Makes the API answer the next creation of an organization with 429. */
export async function limitNextOrganizationCreation(): Promise<void> {
  await fakeApi('/__organizations/limit', 'POST');
}

/** What `createTask()` sets of a task: the title, and what else the test needs. */
export interface CreateTaskOptions {
  title: string;
  /** By default, Acme. */
  organizationId?: string;
  description?: string;
  /** By default, `todo`. */
  status?: FakeTask['status'];
  dueAt?: string;
  /** By default, 2026-12-01. */
  createdAt?: string;
  /** The email of a member of the organization; by default, none. */
  assignee?: string;
  /**
   * The email of the account that created it, or `null` for one that was
   * deleted; by default, ana.
   */
  author?: string | null;
}

/**
 * Creates a task, of Acme by default, by ana by default, without the page. Returns its
 * id: they grow in the order of creation, and the list shows the newest
 * first.
 */
export async function createTask(
  task: CreateTaskOptions,
): Promise<{ id: string }> {
  const response = await fakeApi('/__tasks', 'POST', task);
  return (await response.json()) as { id: string };
}

/**
 * Deletes the task of `id`, as another page would: what the page in sight
 * does not know.
 */
export async function deleteTaskBehind(id: string): Promise<void> {
  await fakeApi(`/__tasks/${id}`, 'DELETE');
}

/** The tasks of every organization, as the fake API keeps them. */
export async function readTasks(): Promise<FakeTask[]> {
  return (await fakeApi('/__tasks', 'GET')).json() as Promise<FakeTask[]>;
}

/** The button of the account menu, at the bottom of the sidebar. */
export const accountMenu = (page: Page) =>
  sidebar(page).getByRole('button', { name: /^Menu da conta/ });

/**
 * Opens the account menu. Before React takes the page over, a click does
 * nothing: clicks again.
 */
export async function openAccountMenu(page: Page) {
  await expect(async () => {
    await accountMenu(page).click();
    await expect(page.getByRole('menu')).toBeVisible({ timeout: 1_000 });
  }).toPass();
}

// An item of the account menu, and an option of its submenu "Tema".
export const menuItem = (page: Page, name: string) =>
  page.getByRole('menuitem', { name, exact: true });
export const themeOption = (page: Page, name: string) =>
  page.getByRole('menuitemradio', { name, exact: true });

/** Opens the account menu and its submenu "Tema". */
export async function openThemeMenu(page: Page) {
  await openAccountMenu(page);
  await menuItem(page, 'Tema').click();
  await expect(themeOption(page, 'Sistema')).toBeVisible();
}

/**
 * Has the browser keep `theme`, as the submenu "Tema" keeps it, with the
 * operating system in the other one: the page shows the choice, not the
 * system.
 */
export async function storeTheme(page: Page, theme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
  await page.addInitScript(
    (value) => localStorage.setItem('theme', value),
    theme,
  );
}

/** The choice the Select of the field of `label` shows. */
export const chosenOption = (page: Page, label: string) =>
  field(page, label).locator('[data-slot="select-value"]');

/**
 * Clicks `trigger` until `target` shows: before React takes the page over,
 * a click does nothing.
 */
export async function clickUntilVisible(trigger: Locator, target: Locator) {
  await expect(async () => {
    await trigger.click();
    await expect(target).toBeVisible({ timeout: 1_000 });
  }).toPass();
}

/** Opens the list of the Select of the field of `label`. */
export const openSelect = (page: Page, label: string) =>
  clickUntilVisible(field(page, label), page.getByRole('listbox'));

/** Chooses `name` in the Select of the field of `label`. */
export async function chooseOption(page: Page, label: string, name: string) {
  await openSelect(page, label);
  await page.getByRole('option', { name, exact: true }).click();
  await expect(chosenOption(page, label)).toHaveText(name);
}

/**
 * Opens the list of the Select of the field of `label`, in `dialog`, at
 * 390px and at 1440px, and expects it by the field and inside the dialog,
 * not moved across the page. Leaves the page at the size it found.
 */
export async function expectListByField(
  page: Page,
  dialog: Locator,
  label: string,
) {
  const size = page.viewportSize();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await openSelect(page, label);
    await expect(async () => {
      const [list, trigger, frame] = await Promise.all([
        page.getByRole('listbox').boundingBox(),
        field(page, label).boundingBox(),
        dialog.boundingBox(),
      ]);
      if (!list || !trigger || !frame) throw new Error('nothing in sight');
      // Over the field, or right under or over it.
      const gap = Math.max(
        list.y - (trigger.y + trigger.height),
        trigger.y - (list.y + list.height),
        0,
      );
      expect(gap).toBeLessThanOrEqual(8);
      expect(list.x).toBeGreaterThanOrEqual(frame.x);
      expect(list.x + list.width).toBeLessThanOrEqual(frame.x + frame.width);
      expect(list.x).toBeLessThan(trigger.x + trigger.width);
      expect(list.x + list.width).toBeGreaterThan(trigger.x);
    }).toPass({ timeout: 5_000 });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
  }
  if (size) await page.setViewportSize(size);
}

/** Opens the calendar of the field "Prazo". */
export const openDueCalendar = (page: Page) =>
  clickUntilVisible(field(page, 'Prazo'), page.getByRole('grid'));

/**
 * Opens the alert dialog that confirms deleting the task of `title`, from
 * the button "Excluir" of its page. The dialog.
 */
export async function openDeleteDialog(page: Page, title: string) {
  const dialog = page.getByRole('alertdialog', {
    name: `Excluir a tarefa ${title}?`,
  });
  await clickUntilVisible(
    main(page).getByRole('button', { name: 'Excluir' }),
    dialog,
  );
  return dialog;
}

/** One day before now: a due date that passed. */
export const yesterday = () =>
  new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

/** The button of the menu "⋯" of the member of `email`, in sight. */
export const memberMenuButton = (page: Page, email: string) =>
  main(page)
    .getByRole('button', { name: `Ações de ${email}`, exact: true })
    .filter({ visible: true });

/** Opens the menu "⋯" of the member of `email`. The menu. */
export async function openMemberMenu(page: Page, email: string) {
  const menu = page.getByRole('menu');
  await clickUntilVisible(memberMenuButton(page, email), menu);
  return menu;
}

/**
 * Chooses `item` in the menu "⋯" of the member of `email`, and waits for
 * the dialog of `dialogName` it opens. The dialog.
 */
export async function openMemberDialog(
  page: Page,
  email: string,
  item: 'Mudar papel' | 'Remover da organização',
  dialogName: string,
) {
  const menu = await openMemberMenu(page, email);
  await menu.getByRole('menuitem', { name: item }).click();
  const dialog = page.getByRole(
    item === 'Mudar papel' ? 'dialog' : 'alertdialog',
    { name: dialogName },
  );
  await expect(dialog).toBeVisible();
  return dialog;
}

// ── 08-web-zona-de-perigo ──────────────────────────────────────────────────

/** The name of the active organization, in the sidebar. */
export const activeOrganization = (page: Page) =>
  sidebar(page).getByRole('button', { name: /^Organização ativa: / });

/** A card of the tab Danger zone, by its title. */
export const dangerCard = (page: Page, title: string) =>
  main(page).getByRole('region', { name: title }).filter({ visible: true });

/**
 * Opens the dialog of `name`, an alert dialog or not, from the button of
 * `title` of the card of the same title, in the tab Danger zone. The
 * dialog.
 */
export async function openDangerDialog(
  page: Page,
  title: string,
  name: string,
  role: 'dialog' | 'alertdialog' = 'dialog',
) {
  const dialog = page.getByRole(role, { name });
  await clickUntilVisible(
    dangerCard(page, title).getByRole('button', { name: title }),
    dialog,
  );
  return dialog;
}

// ── 09-web-convites ────────────────────────────────────────────────────────

/**
 * The button "Convidar" of the tab in sight: the one of the empty state,
 * when there is one, which comes after the one of the bar of the page;
 * else the one of the bar.
 */
export const inviteButton = (page: Page) =>
  main(page)
    .getByRole('button', { name: 'Convidar', exact: true })
    .filter({ visible: true })
    .last();

/** Opens the dialog "Convidar" of the organization of `name` from its button. The dialog. */
export async function openInviteDialog(page: Page, name = 'Acme') {
  const dialog = page.getByRole('dialog', { name: `Convidar para a ${name}` });
  await clickUntilVisible(inviteButton(page), dialog);
  return dialog;
}

/**
 * Invites `to` as `role` from the dialog "Convidar" of the tab in sight:
 * opens it, fills it and sends it. The dialog.
 */
export async function inviteFromDialog(
  page: Page,
  to: string,
  role?: 'Administrador' | 'Membro',
) {
  const dialog = await openInviteDialog(page);
  await field(page, 'Email').fill(to);
  if (role) await chooseOption(page, 'Papel', role);
  await dialog.getByRole('button', { name: 'Convidar', exact: true }).click();
  return dialog;
}

/** The button of the menu "⋯" of the invitation of `email`, in sight. */
export const invitationMenuButton = (page: Page, email: string) =>
  main(page)
    .getByRole('button', {
      name: `Ações do convite para ${email}`,
      exact: true,
    })
    .filter({ visible: true });

/** Opens the menu "⋯" of the invitation of `email`. The menu. */
export async function openInvitationMenu(page: Page, email: string) {
  const menu = page.getByRole('menu');
  await clickUntilVisible(invitationMenuButton(page, email), menu);
  return menu;
}

/**
 * Chooses "Cancelar convite" in the menu of the invitation of `email`, and
 * waits for the alert dialog it opens. The dialog.
 */
export async function openCancelInvitationDialog(page: Page, email: string) {
  const menu = await openInvitationMenu(page, email);
  await menu.getByRole('menuitem', { name: 'Cancelar convite' }).click();
  const dialog = page.getByRole('alertdialog', {
    name: `Cancelar o convite para ${email}?`,
  });
  await expect(dialog).toBeVisible();
  return dialog;
}

// ── 06-web-cadastro ────────────────────────────────────────────────────────

/**
 * Signs up through the form, as `signUp()`, then takes the account out of
 * the "Minha organização" the sign-up gave it: an account of no
 * organization, on the account page.
 */
export async function signUpWithoutOrganization(
  page: Page,
  account: string = CARLA,
) {
  await signUp(page, account);
  for (const { organizationId } of await membershipsOf(account)) {
    await dropMember(organizationId, account);
  }
  await page.goto('/account');
}

// ── 07-web-pessoas ─────────────────────────────────────────────────────────

/** Gives the account of `email` the name, or none with `null`. */
export async function nameAccount(
  email: string,
  name: string | null,
): Promise<void> {
  await fakeApi('/__accounts', 'PATCH', { email, name });
}

/** Expects `below` under `top`, on the page: the email under a name. */
export async function expectBelow(top: Locator, below: Locator) {
  const [topBox, belowBox] = await Promise.all([
    top.boundingBox(),
    below.boundingBox(),
  ]);
  expect(belowBox!.y).toBeGreaterThanOrEqual(topBox!.y + topBox!.height);
}

// ── 08-web-perfil ──────────────────────────────────────────────────────────

/** Makes the account of `email` `role` in the system: `admin` or `user`. */
export async function setSystemRole(
  email: string,
  role: components['schemas']['UserResponse']['role'],
): Promise<void> {
  await fakeApi('/__accounts', 'PATCH', { email, role });
}

// ── 09-web-seguranca ───────────────────────────────────────────────────────

/** What a session of another browser has, as the list of the account shows it. */
export interface OtherSessionOptions {
  browser?: string;
  os?: string;
  /** When it was last used: now, by default. */
  lastActiveAt?: Date;
}

/**
 * One more session of the account of `email`, as from another browser,
 * with the browser and the system the API would read. Its id and token.
 */
export async function openOtherSession(
  email: string,
  { browser, os, lastActiveAt }: OtherSessionOptions = {},
): Promise<{ id: string; token: string }> {
  const response = await fakeApi('/__sessions', 'POST', {
    email,
    browser,
    os,
    lastActiveAt: lastActiveAt?.toISOString(),
  });
  return response.json() as Promise<{ id: string; token: string }>;
}

/** Every session the fake API opened, with the `User-Agent` of its login. */
export async function readSessions(): Promise<FakeSessionAgent[]> {
  return (await fakeApi('/__sessions', 'GET')).json() as Promise<
    FakeSessionAgent[]
  >;
}

/** Ends the session of `token`, as its own browser signing out does. */
export async function endSessionBehind(token: string): Promise<void> {
  const response = await fetch(
    `${process.env.FAKE_API_URL}/api/v1/auth/logout`,
    {
      method: 'POST',
      headers: { Cookie: `${FAKE_API_SESSION_COOKIE}=${token}` },
    },
  );
  expect(response.status).toBe(204);
}

/** The moment `minutes` minutes ago. */
export const minutesAgo = (minutes: number) =>
  new Date(Date.now() - minutes * 60_000);

/**
 * Signs ana in through the form in a browser without JavaScript, which
 * lands on the account: not `signIn()`, which waits on what needs it.
 */
export async function signInWithoutJavaScript(page: Page) {
  await page.goto('/login');
  await fillLogin(page, ANA);
  await expect(page).toHaveURL('/account');
}

// ── 10-web-zona-de-perigo ──────────────────────────────────────────────────

/**
 * What axe finds wrong in the page with the pointer over `target`: waits
 * for the color of its hover, and not the one at rest, before reading it.
 */
export async function violationsOnHover(page: Page, target: Locator) {
  const background = () =>
    target.evaluate((element) => getComputedStyle(element).backgroundColor);
  const atRest = await background();

  await target.hover();

  await expect.poll(background).not.toBe(atRest);
  return violationsOf(page);
}

// ── 05-web-avatar (006-upload-redesign) ────────────────────────────────────

/** The URL of an image of the bucket of the fake API: a WebP of 256×256. */
export const imageUrl = (name: string) =>
  `${process.env.FAKE_API_URL}/__images/${name}.webp`;

/** A URL of the bucket that answers 404: an image that is gone. */
export const goneImageUrl = (name: string) =>
  `${process.env.FAKE_API_URL}/__images/gone/${name}.webp`;

/** Gives the account of `email` the photo of `photoUrl`, or none with `null`. */
export async function setPhoto(
  email: string,
  photoUrl: string | null,
): Promise<void> {
  await fakeApi('/__accounts', 'PATCH', { email, photoUrl });
}

/** Gives the organization of `name` the logo of `logoUrl`, or none with `null`. */
export async function setLogo(
  name: string,
  logoUrl: string | null,
): Promise<void> {
  await fakeApi('/__organizations', 'PATCH', { name, logoUrl });
}

// ── 06-web-foto (006-upload-redesign) ──────────────────────────────────────

/**
 * What the next upload, of a photo or of a logo, answers: a 422
 * invalid_image or a 503 storage_unavailable, or the upload after
 * `delayMs`.
 */
export async function setNextUpload(
  next: { status: 422 | 503 } | { delayMs: number },
): Promise<void> {
  await fakeApi('/__uploads/next', 'POST', next);
}

/** The last image the fake API received, as it came: base64 and its type. */
export async function lastUpload(): Promise<{ base64: string; type: string }> {
  const response = await fakeApi('/__uploads/last', 'GET');
  return {
    base64: Buffer.from(await response.arrayBuffer()).toString('base64'),
    type: response.headers.get('content-type') ?? '',
  };
}

/** An image file of `type`, `width`×`height`, drawn in the browser of `page`, opaque, in colors. */
async function imageFileOf(
  page: Page,
  width: number,
  height: number,
  type: 'image/jpeg' | 'image/png',
): Promise<{ name: string; mimeType: string; buffer: Buffer }> {
  const dataUrl = await page.evaluate(
    ([w, h, mime]) => {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const context = canvas.getContext('2d')!;
      const gradient = context.createLinearGradient(0, 0, w, h);
      gradient.addColorStop(0, '#d0453a');
      gradient.addColorStop(1, '#3a6fd0');
      context.fillStyle = gradient;
      context.fillRect(0, 0, w, h);
      return canvas.toDataURL(mime, 0.9);
    },
    [width, height, type] as const,
  );
  return {
    name: type === 'image/png' ? 'imagem.png' : 'foto.jpg',
    mimeType: type,
    buffer: Buffer.from(dataUrl.split(',')[1], 'base64'),
  };
}

/** A JPEG of `width`×`height`, drawn in the browser of `page`, in colors. */
export const jpegOf = (page: Page, width: number, height: number) =>
  imageFileOf(page, width, height, 'image/jpeg');

// ── 07-web-logo (006-upload-redesign) ──────────────────────────────────────

/** An opaque PNG of `width`×`height`, drawn in the browser of `page`, in colors. */
export const pngOf = (page: Page, width: number, height: number) =>
  imageFileOf(page, width, height, 'image/png');

// ── 04-tarefas-lista ───────────────────────────────────────────────────────

/** The box of `locator` in the page, which has to be in sight. */
export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box as NonNullable<typeof box>;
}

/**
 * The instant `days` from today, at noon in Brasília. Relative to today,
 * since the server, which tells what is overdue, runs on the real clock.
 */
export function inDays(days: number): string {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
  }).format(new Date());
  const day = new Date(`${today}T12:00:00-03:00`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString();
}

/**
 * Opens the tasks of Acme, up to the list: its Skeleton, before it, has the
 * links of the bar too, under a title without the organization.
 */
export async function openTasks(page: Page) {
  await page.goto('/tasks');
  await expect(
    main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' }),
  ).toBeVisible();
}

// ── 05-tarefa-detalhe (007-layout-moderno) ─────────────────────────────────

/** The description of the task to read, or what takes its place. */
export const taskDescription = (page: Page) =>
  main(page).locator('[data-slot="task-description"]');

// ── 06-toasts ──────────────────────────────────────────────────────────────

/** The toasts in sight: with JavaScript, a notice of success shows in one. */
export const toasts = (page: Page) => page.locator('[data-sonner-toast]');

/** The toast of `text`. */
export const noticeToast = (page: Page, text: string) =>
  toasts(page).filter({ hasText: text });

/** The text of the newest toast: the Sonner puts it first. */
export const successToast = (page: Page) =>
  toasts(page).first().getByRole('status');

// ── 07-organizacao-e-conta ─────────────────────────────────────────────────

/**
 * The button over the avatar of the header of the area, by its name:
 * "Enviar foto" or "Alterar foto", "Enviar logo" or "Alterar logo".
 */
export const avatarButton = (page: Page, name: string) =>
  main(page)
    .locator('[data-slot="image-upload"]')
    .getByRole('button', { name, exact: true });

/** The line under the name, in the header of the area: a refusal or a notice. */
export const imageLine = (page: Page) =>
  main(page).locator('[data-slot="image-upload-line"]');

/** Opens the menu of `name`, "Alterar foto" or "Alterar logo". The menu. */
export async function openAvatarMenu(page: Page, name: string) {
  const menu = page.getByRole('menu');
  await clickUntilVisible(avatarButton(page, name), menu);
  return menu;
}

/**
 * Waits for the page to be still: for its animations to end, as a menu that
 * grows in, and for the ones about to begin. One cut short rejects, and the
 * one in its place is waited too; one that loops never ends, and is not
 * waited.
 */
export async function animationsEnd(page: Page) {
  await page.evaluate(async () => {
    // In sight, but for a moment not in `getAnimations()`: Base UI shows an
    // element with `data-starting-style`, and Sonner a toast not mounted, and
    // only then takes it off, which starts the transition.
    const aboutToBegin = () =>
      [
        ...document.querySelectorAll(
          '[data-starting-style], [data-sonner-toast][data-mounted="false"]',
        ),
      ].some((element) => element.checkVisibility());
    const running = () =>
      document
        .getAnimations()
        .filter(
          ({ effect, playState }) =>
            playState !== 'finished' &&
            effect?.getComputedTiming().endTime !== Infinity,
        );

    for (;;) {
      const animations = running();
      if (animations.length > 0) {
        await Promise.allSettled(animations.map(({ finished }) => finished));
      } else if (aboutToBegin()) {
        await new Promise(requestAnimationFrame);
      } else {
        return;
      }
    }
  });
}

/** A file to give the choice of a file of the browser. */
export interface ChosenFile {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

/**
 * Chooses `file` from `trigger` of the button of the avatar: "Enviar foto"
 * or "Enviar logo", which open the choice of a file; or "Trocar foto" or
 * "Trocar logo", items of the menu that "Alterar foto" or "Alterar logo"
 * opens first.
 */
export async function chooseImageFrom(
  page: Page,
  trigger: string,
  file: ChosenFile,
) {
  const chooser = page.waitForEvent('filechooser');
  if (trigger.startsWith('Trocar')) {
    const menu = await openAvatarMenu(
      page,
      trigger.replace('Trocar', 'Alterar'),
    );
    await menu.getByRole('menuitem', { name: trigger, exact: true }).click();
  } else {
    await avatarButton(page, trigger).click();
  }
  await (await chooser).setFiles(file);
}

// ── the phone (007-layout-moderno) ─────────────────────────────────────────

/** The window of a phone. */
export const PHONE = { width: 390, height: 844 };

/** The button of the bar of the phone that opens the menu, the only banner. */
export const phoneMenuButton = (page: Page) =>
  page.getByRole('banner').getByRole('button', { name: 'Abrir menu' });

/** The drawer of the menu, on the phone. */
export const menuDrawer = (page: Page) =>
  page.getByRole('dialog', { name: 'Menu lateral' });

/**
 * Signs `account` in, on the computer, and makes the window a phone, or
 * `size`.
 */
export async function signInOnThePhone(
  page: Page,
  account: string = ANA,
  size: { width: number; height: number } = PHONE,
) {
  await signIn(page, account);
  // After the login: on a phone, the sidebar it checks is closed.
  await page.setViewportSize(size);
}

/**
 * Chooses `file` from `trigger`, as `chooseImageFrom`, and waits for the
 * dialog of the crop of `name` ready: "Salvar" enabled, once the image
 * loaded. The dialog.
 */
export async function openCropDialog(
  page: Page,
  trigger: string,
  file: ChosenFile,
  name: 'Recortar a foto' | 'Recortar o logo',
) {
  await chooseImageFrom(page, trigger, file);
  const dialog = page.getByRole('dialog', { name });
  await expect(dialog.getByRole('button', { name: 'Salvar' })).toBeEnabled();
  return dialog;
}
