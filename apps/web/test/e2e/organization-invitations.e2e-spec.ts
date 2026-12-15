import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  BIA,
  CARLA,
  cancelInvitations,
  createOrganization,
  email,
  failNextInvitation,
  fieldError,
  formAlert,
  invitationsOf,
  invite,
  main,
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

const detailPath = (organizationId: string) =>
  `/organizations/${organizationId}/invitations`;

/** The section of the pending invitations, of the page in sight. */
const invitationsSection = (page: Page) =>
  page
    .getByRole('region', { name: 'Convites pendentes' })
    .filter({ visible: true });
// Only the list of the invitations: the alert of the form lists links too.
const invitationRows = (page: Page) =>
  invitationsSection(page)
    .getByRole('list', { name: 'Convites' })
    .getByRole('listitem');
const invitationRow = (page: Page, to: string) =>
  invitationRows(page).filter({ hasText: to });
const moreInvitations = (page: Page) =>
  page.getByRole('link', { name: 'Mais convites' }).filter({ visible: true });
const roleSelect = (page: Page) =>
  invitationsSection(page).getByLabel('Papel', { exact: true });
const inviteButton = (page: Page) =>
  invitationsSection(page).getByRole('button', { name: 'Convidar' });

/** Fills the form of the invitation with `to` and `role`, and submits it. */
async function inviteFromPage(page: Page, to: string, role?: string) {
  await email(page).fill(to);
  if (role) await roleSelect(page).selectOption({ label: role });
  await inviteButton(page).click();
}

/** Signs in as ana and opens the page of the organization of `id`. */
async function openAsAna(page: Page, id: string = FAKE_ORGANIZATION.id) {
  await signIn(page, ANA);
  await page.goto(detailPath(id));
  await expect(invitationsSection(page)).toBeVisible();
}

test('CA-21: invites', async ({ page }) => {
  await openAsAna(page);

  await inviteFromPage(page, CARLA, 'administrador');

  await expect(
    visibleText(page, `Convite enviado para ${CARLA}`),
  ).toBeVisible();
  await expect(invitationRow(page, CARLA)).toContainText('administrador');
  await expect(email(page)).toHaveValue('');
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-22: refuses a member', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: BIA, role: 'member' },
  ]);
  await openAsAna(page, acme);

  await inviteFromPage(page, BIA);

  await expect(fieldError(page, 'Email')).toHaveText(
    'Este email já é de um membro da organização',
  );
  await expect(visibleText(page, 'Nenhum convite pendente.')).toBeVisible();
  expect(await invitationsOf(acme)).toEqual([]);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-23: tells the email failed', async ({ page }) => {
  await openAsAna(page);
  await failNextInvitation();

  await inviteFromPage(page, CARLA);

  await expect(formAlert(page)).toContainText(
    'Não foi possível enviar o convite. Tente de novo.',
  );
  await expect(email(page)).toHaveValue(CARLA);
  expect(await invitationsOf(FAKE_ORGANIZATION.id)).toEqual([]);
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-24: lists the pending invitations', async ({ page }) => {
  // The 15/12 of the scenario, in a year that does not pass: the API leaves
  // out the invitations that expired, and the test would stop working.
  await invite(CARLA, {
    role: 'member',
    expiresAt: '2099-12-15T12:00:00.000Z',
  });

  await openAsAna(page);

  await expect(invitationRows(page)).toHaveCount(1);
  await expect(invitationRow(page, CARLA)).toContainText('membro');
  await expect(invitationRow(page, CARLA)).toContainText('vence em 15/12/2099');
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-25: pages the invitations', async ({ page }) => {
  for (let index = 1; index <= 21; index += 1) {
    await invite(`convidado-${String(index).padStart(2, '0')}@example.com`);
  }
  const invitations = await invitationsOf(FAKE_ORGANIZATION.id);
  expect(invitations).toHaveLength(21);

  await openAsAna(page);

  await expect(invitationRows(page)).toHaveCount(20);
  await expect(moreInvitations(page)).toHaveAttribute(
    'href',
    `${detailPath(FAKE_ORGANIZATION.id)}?invitationsCursor=${invitations[19].id}`,
  );
  await moreInvitations(page).click();

  await expect(page).toHaveURL(/\?invitationsCursor=/);
  await expect(invitationRows(page)).toHaveCount(1);
  await expect(invitationRows(page)).toContainText(invitations[20].email);
  await expect(moreInvitations(page)).toHaveCount(0);
});

test('offers an admin to invite as a member only', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: BIA, role: 'admin' },
  ]);
  await signIn(page, BIA);

  await page.goto(detailPath(acme));

  await expect(roleSelect(page).getByRole('option')).toHaveText(['membro']);
});

test('shows no invitation to a member', async ({ page }) => {
  const acme = await createOrganization('Acme', [
    { email: ANA, role: 'owner' },
    { email: BIA, role: 'member' },
  ]);
  await signIn(page, BIA);

  // Not the tab of the invitations, which a member does not see.
  await page.goto(`/organizations/${acme}/members`);

  await expect(
    page.getByRole('heading', { level: 1, name: 'Acme' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Membros' }).filter({ visible: true }),
  ).toBeVisible();
  await expect(invitationsSection(page)).toHaveCount(0);
});

test('tells, in the alert, the email the browser refuses', async ({ page }) => {
  await openAsAna(page);

  await inviteFromPage(page, 'carla');

  await expect(fieldError(page, 'Email')).toHaveText('Informe um email válido');
  await expect(formAlert(page)).toContainText('Email: Informe um email válido');
  expect(await violationsOf(page)).toEqual([]);
});

const CANCEL_QUESTION = `Cancelar o convite para ${CARLA}?`;

/** Opens the confirmation of the cancel of the invitation of carla. */
async function askToCancelCarla(page: Page) {
  await invite(CARLA);
  await openAsAna(page);
  await invitationRow(page, CARLA)
    .getByRole('link', { name: 'Cancelar' })
    .click();
  await expect(visibleText(page, CANCEL_QUESTION)).toBeVisible();
}

test('CA-26: cancels an invitation', async ({ page }) => {
  await askToCancelCarla(page);
  expect(await violationsOf(page)).toEqual([]);

  await invitationRow(page, CARLA)
    .getByRole('button', { name: 'Cancelar convite' })
    .click();

  await expect(page.getByRole('status')).toHaveText(
    `Convite para ${CARLA} cancelado`,
  );
  await expect(invitationRow(page, CARLA)).toHaveCount(0);
  await expect(visibleText(page, 'Nenhum convite pendente.')).toBeVisible();
  expect(await invitationsOf(FAKE_ORGANIZATION.id)).toEqual([]);
  expect(await violationsOf(page)).toEqual([]);
});

test('going back keeps the invitation', async ({ page }) => {
  await askToCancelCarla(page);

  await invitationRow(page, CARLA)
    .getByRole('link', { name: 'Voltar' })
    .click();

  await expect(page).toHaveURL(detailPath(FAKE_ORGANIZATION.id));
  await expect(visibleText(page, CANCEL_QUESTION)).toHaveCount(0);
  await expect(invitationRow(page, CARLA)).toBeVisible();
  expect(await invitationsOf(FAKE_ORGANIZATION.id)).toHaveLength(1);
});

test('tells the invitation was already cancelled', async ({ page }) => {
  await askToCancelCarla(page);
  await cancelInvitations();

  await invitationRow(page, CARLA)
    .getByRole('button', { name: 'Cancelar convite' })
    .click();

  await expect(
    main(page).getByRole('alert').filter({ visible: true }),
  ).toContainText('O convite não existe mais.');
  await expect(visibleText(page, 'Nenhum convite pendente.')).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);
});
