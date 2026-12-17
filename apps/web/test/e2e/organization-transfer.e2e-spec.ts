import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  chooseOption,
  chosenOption,
  dangerCard,
  dropMember,
  expectBelow,
  expectListByField,
  main,
  membersOf,
  nameAccount,
  openDangerDialog,
  openSelect,
  resetAuth,
  setApiState,
  setMemberRole,
  signIn,
  unverifyEmail,
  violationsOf,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const DANGER = `/organizations/${ACME}/danger`;
const CAIO = 'caio@example.com';
const TRANSFER = 'Transferir a propriedade';
const DIALOG = 'Transferir a propriedade da Acme';
const NEW_OWNER = 'Novo proprietário';
// The options of the members, by the name, or "Sem nome", and the email.
const BIA_OPTION = `Sem nome ${BIA}`;
const CAIO_OPTION = `Sem nome ${CAIO}`;

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const rolesOfAcme = async () =>
  Object.fromEntries(
    (await membersOf(ACME)).map(({ email, role }) => [email, role]),
  );

const confirm = (dialog: Locator) =>
  dialog.getByRole('button', { name: 'Transferir', exact: true });

/** The alert of the page in sight, of the success or of the error. */
const visibleAlert = (page: Page, role: 'status' | 'alert') =>
  main(page).getByRole(role).filter({ visible: true });

/**
 * Acme with ana its owner, bia a member and caio an admin: bia comes before
 * caio in the order of the emails, so choosing caio is a choice.
 */
async function acmeWithCandidates() {
  await addMember(ACME, BIA, 'member');
  await addMember(ACME, CAIO, 'admin');
}

/** Signs ana in, opens the tab and the dialog of the transfer. */
async function askToTransfer(page: Page) {
  await signIn(page, ANA);
  await page.goto(DANGER);
  return openDangerDialog(page, TRANSFER, DIALOG);
}

test('CA-27: transfers the ownership to the member chosen', async ({
  page,
}) => {
  await acmeWithCandidates();
  await nameAccount(BIA, 'Bia Lima');
  const dialog = await askToTransfer(page);
  await expect(dialog).toContainText(
    'Quem você escolher vira proprietário, e você passa a ser administrador.',
  );
  // The first candidate, in the order of the emails: the name and the
  // email on one line.
  await expect(chosenOption(page, NEW_OWNER)).toHaveText(`Bia Lima ${BIA}`);
  expect(await violationsOf(page)).toEqual([]);
  await expectListByField(page, dialog, NEW_OWNER);

  await openSelect(page, NEW_OWNER);
  // Each by the name, or "Sem nome", with the email below it.
  await expect(page.getByRole('option')).toHaveText([
    `Bia Lima ${BIA}`,
    CAIO_OPTION,
  ]);
  await expectBelow(
    page.getByRole('option').getByText('Sem nome'),
    page.getByRole('option').getByText(CAIO),
  );
  expect(await violationsOf(page)).toEqual([]);
  await page.keyboard.press('Escape');
  await chooseOption(page, NEW_OWNER, CAIO_OPTION);
  await confirm(dialog).click();

  await expect(visibleAlert(page, 'status')).toHaveText(
    `A propriedade foi transferida para ${CAIO}`,
  );
  expect(new URL(page.url()).pathname).toBe(DANGER);
  await expect(visibleText(page, 'Administrador')).toBeVisible();
  await expect(dangerCard(page, TRANSFER)).toHaveCount(0);
  await expect(dangerCard(page, 'Excluir a organização')).toHaveCount(0);
  await expect(dangerCard(page, 'Sair da organização')).toBeVisible();
  expect(await rolesOfAcme()).toMatchObject({
    [ANA]: 'admin',
    [BIA]: 'member',
    [CAIO]: 'owner',
  });
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-28: with every member an owner, the card has no button', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'owner');
  await signIn(page, ANA);

  await page.goto(DANGER);

  const card = dangerCard(page, TRANSFER);
  await expect(card).toContainText(
    'Convide alguém ou promova um membro antes de transferir.',
  );
  await expect(card.getByRole('button')).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);
});

test('cancelling in the dialog changes nothing', async ({ page }) => {
  await acmeWithCandidates();
  const dialog = await askToTransfer(page);

  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();

  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(DANGER);
  expect(await rolesOfAcme()).toMatchObject({
    [ANA]: 'owner',
    [CAIO]: 'admin',
  });
});

test('to one who left by another page, goes back to the tab telling it', async ({
  page,
}) => {
  await acmeWithCandidates();
  const dialog = await askToTransfer(page);
  await chooseOption(page, NEW_OWNER, CAIO_OPTION);
  await dropMember(ACME, CAIO);

  await confirm(dialog).click();

  await expect(visibleAlert(page, 'alert')).toHaveText(
    `${CAIO} não está mais na organização.`,
  );
  await expect(dialog).toBeHidden();
  expect(new URL(page.url()).pathname).toBe(DANGER);
  expect(await rolesOfAcme()).toMatchObject({ [ANA]: 'owner' });
});

test('to one who became an owner, goes back to the tab telling it', async ({
  page,
}) => {
  await acmeWithCandidates();
  const dialog = await askToTransfer(page);
  await chooseOption(page, NEW_OWNER, CAIO_OPTION);
  await setMemberRole(ACME, CAIO, 'owner');

  await confirm(dialog).click();

  await expect(visibleAlert(page, 'alert')).toHaveText(
    'Este membro já é proprietário da organização.',
  );
  await expect(dialog).toBeHidden();
  expect(new URL(page.url()).pathname).toBe(DANGER);
  // The candidates of now: bia only.
  const again = await openDangerDialog(page, TRANSFER, DIALOG);
  await openSelect(page, NEW_OWNER);
  await expect(page.getByRole('option')).toHaveText([BIA_OPTION]);
  await page.keyboard.press('Escape');
  await expect(again).toBeVisible();
});

test('when the role changed, goes to the tab General telling it', async ({
  page,
}) => {
  await acmeWithCandidates();
  await addMember(ACME, 'duda@example.com', 'owner');
  const dialog = await askToTransfer(page);
  // Another owner makes ana an admin.
  await setMemberRole(ACME, ANA, 'admin');

  await confirm(dialog).click();

  await expect(visibleAlert(page, 'alert')).toHaveText(
    'Você não tem mais permissão para isso.',
  );
  expect(new URL(page.url()).pathname).toBe(`/organizations/${ACME}`);
  expect(await rolesOfAcme()).toMatchObject({ [CAIO]: 'admin' });
});

test('without a verified email, the dialog links to the account', async ({
  page,
}) => {
  await acmeWithCandidates();
  await unverifyEmail(ANA);
  const dialog = await askToTransfer(page);

  await confirm(dialog).click();

  const alert = dialog.getByRole('alert');
  await expect(alert).toContainText(
    'Não foi possível transferir a propriedade',
  );
  await expect(alert).toContainText(
    'Confirme seu email para mudar a organização.',
  );
  await expect(
    alert.getByRole('link', { name: 'Ir para a conta' }),
  ).toHaveAttribute('href', '/account');
  await expect(dialog).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);
});

test('with the API down, the dialog shows the error and stays open', async ({
  page,
}) => {
  await acmeWithCandidates();
  const dialog = await askToTransfer(page);
  await setApiState('offline');

  await confirm(dialog).click();

  await expect(dialog.getByRole('alert')).toContainText(
    'Algo deu errado. Tente de novo.',
  );
  await expect(dialog).toBeVisible();
  await setApiState('ok');
  expect(await rolesOfAcme()).toMatchObject({ [ANA]: 'owner' });
});

test.describe('accessibility of the tab', () => {
  for (const width of [1440, 390]) {
    test(`at ${width}px, as an owner, with each dialog open`, async ({
      page,
    }) => {
      await acmeWithCandidates();
      await signIn(page, ANA);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(DANGER);
      expect(await violationsOf(page)).toEqual([]);

      for (const [title, name] of [
        ['Sair da organização', 'Sair da Acme?'],
        [TRANSFER, DIALOG],
        ['Excluir a organização', 'Excluir a Acme?'],
      ]) {
        const dialog = await openDangerDialog(page, title, name);
        expect(await violationsOf(page)).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
      }
    });

    test(`at ${width}px, as a member, with the dialog open`, async ({
      page,
    }) => {
      await addMember(ACME, BIA, 'member');
      await signIn(page, BIA);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(DANGER);
      expect(await violationsOf(page)).toEqual([]);

      await openDangerDialog(
        page,
        'Sair da organização',
        'Sair da Acme?',
        'alertdialog',
      );
      expect(await violationsOf(page)).toEqual([]);
    });
  }
});
