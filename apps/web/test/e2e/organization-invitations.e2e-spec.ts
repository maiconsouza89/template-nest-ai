import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  BIA,
  cancelInvitations,
  chooseOption,
  createOrganization,
  emailsTo,
  expectListByField,
  failNextInvitation,
  field,
  fieldError,
  fieldHref,
  formAlert,
  invitationMenuButton,
  invitationsOf,
  invite,
  inviteButton,
  inviteFromDialog,
  main,
  openCancelInvitationDialog,
  openInvitationMenu,
  openInviteDialog,
  resetAuth,
  setApiState,
  signIn,
  violationsOf,
  visibleText,
  successToast,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const ACME = FAKE_ORGANIZATION.id;
const EVA = 'eva@example.com';
const FELIPE = 'felipe@example.com';
const DAY_MS = 24 * 60 * 60 * 1000;
const EMAIL_FAILED = 'Não foi possível enviar o convite. Tente de novo.';

const invitationsPath = (organizationId: string = ACME) =>
  `/organizations/${organizationId}/invitations`;
const MEMBERS = `/organizations/${ACME}/members`;

// The rows of the table, without the one of the headers.
const rows = (page: Page) =>
  main(page).getByRole('table').filter({ visible: true }).locator('tbody tr');
const row = (page: Page, email: string) =>
  rows(page).filter({ hasText: email });
const refusal = (page: Page) =>
  main(page).getByRole('alert').filter({ visible: true });
const loadMore = (page: Page) =>
  main(page).getByRole('button', { name: 'Carregar mais' });
const empty = (page: Page) => visibleText(page, 'Nenhum convite pendente');
const sendButton = (dialog: Locator) =>
  dialog.getByRole('button', { name: 'Convidar', exact: true });

/** A date and time as the page shows the day of it, in Brazil. */
const DATE = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});
const dayOf = (iso: string) => DATE.format(new Date(iso));

/** The URLs the page goes through from now on. */
function trackUrls(page: Page): URL[] {
  const urls: URL[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) urls.push(new URL(frame.url()));
  });
  return urls;
}

/** Signs ana in and opens the page of `path`. */
async function open(page: Page, path: string) {
  await signIn(page, ANA);
  await page.goto(path);
  await expect(
    main(page).getByRole('heading', { level: 1, name: 'Acme' }),
  ).toBeVisible();
}

test('CA-19: invites from the dialog of the tab Members', async ({ page }) => {
  await open(page, MEMBERS);
  const dialog = await openInviteDialog(page);
  await expectListByField(page, dialog, 'Papel');

  await field(page, 'Email').fill(EVA);
  await chooseOption(page, 'Papel', 'Membro');
  await sendButton(dialog).click();

  await expect(dialog).toBeHidden();
  await expect(successToast(page)).toHaveText(`Convite enviado para ${EVA}`);
  await expect(page).toHaveURL(/\/members$/);
  expect(await invitationsOf(ACME)).toMatchObject([
    { email: EVA, role: 'member' },
  ]);
  expect(await emailsTo(EVA, 'invitation')).toHaveLength(1);
});

test('CA-20: the error stays in the dialog', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: BIA, role: 'member' },
  ]);
  await open(page, invitationsPath(acme));

  const dialog = await inviteFromDialog(page, BIA);

  await expect(fieldError(page, 'Email')).toHaveText(
    'Este email já é de um membro da organização',
  );
  await expect(dialog).toBeVisible();
  expect(await invitationsOf(acme)).toEqual([]);
});

test('CA-23: the table of the invitations, and sending one again', async ({
  page,
}) => {
  await invite(EVA, {
    role: 'member',
    expiresAt: new Date(Date.now() + 2 * DAY_MS).toISOString(),
  });
  const [before] = await invitationsOf(ACME);
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, invitationsPath());

  await expect(
    main(page).getByRole('table').getByRole('columnheader'),
  ).toHaveText(['Email', 'Papel', 'Convidado por', 'Vence em', 'Ações']);
  await expect(row(page, EVA).getByRole('cell')).toHaveText([
    EVA,
    'Membro',
    `ANSem nome ${ANA}`,
    dayOf(before.expiresAt),
    '',
  ]);

  const menu = await openInvitationMenu(page, EVA);
  await menu.getByRole('menuitem', { name: 'Reenviar' }).click();

  await expect(successToast(page)).toHaveText(`Convite reenviado para ${EVA}`);
  await expect(refusal(page)).toHaveCount(0);
  const [after] = await invitationsOf(ACME);
  expect(after.id).not.toBe(before.id);
  const sevenDays = Date.now() + 7 * DAY_MS;
  expect(
    Math.abs(new Date(after.expiresAt).getTime() - sevenDays),
  ).toBeLessThan(60_000);
  expect(dayOf(after.expiresAt)).not.toBe(dayOf(before.expiresAt));
  await expect(row(page, EVA).getByRole('cell').nth(3)).toHaveText(
    dayOf(after.expiresAt),
  );
  expect(await emailsTo(EVA, 'invitation')).toHaveLength(2);
});

test('CA-24: cancels an invitation from the dialog', async ({ page }) => {
  await invite(EVA);
  const urls = trackUrls(page);
  await open(page, invitationsPath());

  const dialog = await openCancelInvitationDialog(page, EVA);
  await dialog.getByRole('button', { name: 'Cancelar convite' }).click();

  await expect(successToast(page)).toHaveText(`Convite para ${EVA} cancelado`);
  await expect(empty(page)).toBeVisible();
  await expect(inviteButton(page)).toBeVisible();
  expect(await invitationsOf(ACME)).toEqual([]);
  expect(urls.length).toBeGreaterThan(0);
  for (const url of urls) {
    expect(url.searchParams.has('cancelInvitation')).toBe(false);
  }
});

test('invites from the empty state and from the top of the tab Invitations', async ({
  page,
}) => {
  await open(page, invitationsPath());
  await expect(empty(page)).toBeVisible();

  const first = await inviteFromDialog(page, EVA, 'Administrador');

  await expect(first).toBeHidden();
  await expect(successToast(page)).toHaveText(`Convite enviado para ${EVA}`);
  await expect(page).toHaveURL(/\/invitations$/);
  await expect(row(page, EVA)).toContainText('Administrador');
  await expect(inviteButton(page)).toHaveCount(1);

  await inviteFromDialog(page, FELIPE);

  await expect(successToast(page)).toHaveText(`Convite enviado para ${FELIPE}`);
  await expect(row(page, FELIPE)).toContainText('Membro');
  await expect(rows(page)).toHaveCount(2);
});

test('"Cancelar" and "Voltar" change nothing, and an error does not show again', async ({
  page,
}) => {
  await invite(EVA);
  await open(page, invitationsPath());

  const dialog = await inviteFromDialog(page, 'eva');
  await expect(fieldError(page, 'Email')).toHaveText('Informe um email válido');
  await dialog.getByRole('button', { name: 'Cancelar' }).click();
  await expect(dialog).toBeHidden();

  const again = await openInviteDialog(page);
  await expect(field(page, 'Email')).toHaveValue('');
  await expect(formAlert(page)).toHaveCount(0);
  await expect(fieldError(page, 'Email')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(again).toBeHidden();

  const cancel = await openCancelInvitationDialog(page, EVA);
  await cancel.getByRole('button', { name: 'Voltar' }).click();
  await expect(cancel).toBeHidden();

  await expect(row(page, EVA)).toBeVisible();
  expect(await invitationsOf(ACME)).toHaveLength(1);
});

test('tells, in the alert of the dialog, the email the browser refuses', async ({
  page,
}) => {
  await open(page, invitationsPath());

  await inviteFromDialog(page, 'eva');

  await expect(fieldError(page, 'Email')).toHaveText('Informe um email válido');
  await expect(formAlert(page)).toContainText('Email: Informe um email válido');
  await expect(
    formAlert(page).getByRole('link', {
      name: 'Email: Informe um email válido',
    }),
  ).toHaveAttribute('href', await fieldHref(page, 'Email'));
  expect(await violationsOf(page)).toEqual([]);
});

test('tells the invitation was already cancelled', async ({ page }) => {
  await invite(EVA);
  await open(page, invitationsPath());
  const dialog = await openCancelInvitationDialog(page, EVA);
  await cancelInvitations();

  await dialog.getByRole('button', { name: 'Cancelar convite' }).click();

  await expect(refusal(page)).toContainText('O convite não existe mais.');
  await expect(empty(page)).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);
});

/** Acme with 25 invitations. Their emails. */
async function crowdAcme() {
  await Promise.all(
    Array.from({ length: 25 }, (_, index) =>
      invite(`convidado-${String(index + 1).padStart(2, '0')}@example.com`),
    ),
  );
  return (await invitationsOf(ACME)).map(({ email }) => email);
}

test('"Carregar mais" adds the next invitations, without the cursor in the URL', async ({
  page,
}) => {
  const emails = await crowdAcme();
  await open(page, invitationsPath());
  await expect(rows(page)).toHaveCount(20);

  await loadMore(page).click();

  await expect(rows(page)).toHaveCount(25);
  const shown = await rows(page).locator('td:first-child').allTextContents();
  expect(new Set(shown).size).toBe(25);
  expect(new Set(shown)).toEqual(new Set(emails));
  await expect(loadMore(page)).toHaveCount(0);
  await expect(page).toHaveURL(invitationsPath());
});

test('an old link with a cursor or a confirmation opens the first page', async ({
  page,
}) => {
  const emails = await crowdAcme();
  const [first] = await invitationsOf(ACME);
  await signIn(page, ANA);

  for (const query of [
    `invitationsCursor=${first.id}`,
    `cancelInvitation=${first.id}`,
  ]) {
    await page.goto(`${invitationsPath()}?${query}`);
    await expect(rows(page)).toHaveCount(20);
    await expect(row(page, emails[0])).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  }
});

test('the invitations on a phone', async ({ page }) => {
  await invite(EVA);
  await open(page, invitationsPath());
  // After the login: on a phone, the sidebar it waits on is closed.
  await page.setViewportSize({ width: 390, height: 844 });

  await expect(main(page).getByRole('table')).toBeHidden();
  const item = main(page)
    .getByRole('listitem')
    .filter({ hasText: EVA, visible: true });
  await expect(item).toContainText('Membro');
  await expect(item).toContainText('Vence em');
  await expect(item).toContainText(`Convidado por`);
  await expect(item).toContainText(ANA);
  await expect(invitationMenuButton(page, EVA)).toBeVisible();
});

test.describe('accessibility of the tab', () => {
  for (const width of [1440, 390]) {
    test(`at ${width}px, with the menu and each dialog open`, async ({
      page,
    }) => {
      await invite(EVA);
      await open(page, invitationsPath());
      await page.setViewportSize({ width, height: 900 });

      await openInvitationMenu(page, EVA);
      expect(await violationsOf(page)).toEqual([]);
      await page.keyboard.press('Escape');

      const cancel = await openCancelInvitationDialog(page, EVA);
      expect(await violationsOf(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(cancel).toBeHidden();

      // The error of a field, then the error of the form.
      const dialog = await inviteFromDialog(page, 'eva');
      await expect(fieldError(page, 'Email')).toHaveText(
        'Informe um email válido',
      );
      expect(await violationsOf(page)).toEqual([]);
      await failNextInvitation();
      await field(page, 'Email').fill(EVA);
      await sendButton(dialog).click();
      await expect(formAlert(page)).toContainText(EMAIL_FAILED);
      expect(await violationsOf(page)).toEqual([]);
    });

    test(`at ${width}px, in the empty state, with the dialog open`, async ({
      page,
    }) => {
      await open(page, invitationsPath());
      await page.setViewportSize({ width, height: 900 });
      await expect(empty(page)).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);

      await openInviteDialog(page);
      expect(await violationsOf(page)).toEqual([]);
    });
  }
});

test('CA-30 (005-conta-redesign): the invitation of an account that was deleted', async ({
  page,
}) => {
  await invite(EVA, { invitedBy: null });
  await page.setViewportSize({ width: 1440, height: 900 });

  await open(page, invitationsPath());

  const invitedBy = row(page, EVA).getByRole('cell').nth(2);
  await expect(invitedBy).toHaveText('Conta excluída');
  await expect(invitedBy.locator('[data-slot="avatar"]')).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);
});
