import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  addMember,
  BIA,
  dangerCard,
  main,
  membersOfAcme,
  openDangerDialog,
  resetAuth,
  setApiState,
  setMemberRole,
  signIn,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const DANGER = `/organizations/${ACME}/danger`;
const LEAVE = 'Sair da organização';
const QUESTION = 'Sair da Acme?';
const ONLY_OWNER =
  'Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair.';
const LAST_OWNER =
  'A organização precisa de outro proprietário. Promova outro membro antes.';

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

/** Opens the tab Danger zone of Acme as `account`. */
async function openDanger(page: Page, account: string) {
  await signIn(page, account);
  await page.goto(DANGER);
}

/** Opens the tab as `account` and the alert dialog that confirms leaving. */
async function askToLeave(page: Page, account: string) {
  await openDanger(page, account);
  return openDangerDialog(page, LEAVE, QUESTION, 'alertdialog');
}

const confirm = (dialog: Locator) =>
  dialog.getByRole('button', { name: 'Sair', exact: true });

test('CA-25: leaves the organization, from the dialog', async ({ page }) => {
  // bia plays duda: a member of Acme, of which ana is the owner.
  await addMember(ACME, BIA, 'member');
  // Every URL of the page, from the start.
  const urls: string[] = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) urls.push(frame.url());
  });
  const dialog = await askToLeave(page, BIA);
  await expect(dialog).toContainText(
    'Você deixa de ver as tarefas e os membros da Acme. Para voltar, alguém precisa convidar você de novo.',
  );
  expect(await violationsOf(page)).toEqual([]);

  await confirm(dialog).click();

  await expect(page).toHaveURL(/\/organizations\?/);
  expect(new URL(page.url()).pathname).toBe('/organizations');
  await expect(main(page).getByRole('status')).toHaveText('Você saiu da Acme');
  await expect(main(page).getByRole('link', { name: 'Acme' })).toHaveCount(0);
  expect(await membersOfAcme()).not.toContain(BIA);
  urls.push(page.url());
  expect(urls.filter((url) => new URL(url).searchParams.has('leave'))).toEqual(
    [],
  );
  expect(await violationsOf(page)).toEqual([]);
});

test('CA-26: the only owner is told to transfer first, with no "Sair"', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await openDanger(page, ANA);
  const dialog = await openDangerDialog(page, LEAVE, QUESTION);

  await expect(dialog).toContainText(ONLY_OWNER);
  await expect(
    dialog.getByRole('link', { name: 'Transferir a propriedade' }),
  ).toBeVisible();
  await expect(confirm(dialog)).toHaveCount(0);
  expect(await violationsOf(page)).toEqual([]);

  await dialog.getByRole('link', { name: 'Transferir a propriedade' }).click();

  await expect(dialog).toBeHidden();
  await expect(dangerCard(page, 'Transferir a propriedade')).toBeInViewport();
  expect(await membersOfAcme()).toContain(ANA);
});

test('"Fechar" closes the dialog of the only owner, changing nothing', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await openDanger(page, ANA);
  const dialog = await openDangerDialog(page, LEAVE, QUESTION);

  await dialog
    .getByRole('button', { name: 'Fechar', exact: true })
    .last()
    .click();

  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(DANGER);
  expect(await membersOfAcme()).toContain(ANA);
});

test('an owner of several leaves from the dialog with "Sair"', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'owner');

  const dialog = await askToLeave(page, ANA);
  await expect(dialog).not.toContainText(ONLY_OWNER);
  await confirm(dialog).click();

  await expect(main(page).getByRole('status')).toHaveText('Você saiu da Acme');
  expect(await membersOfAcme()).not.toContain(ANA);
});

test('the last owner, by a change since the page opened, sees why in the dialog', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'owner');
  const dialog = await askToLeave(page, ANA);
  // Another page makes bia a member: ana is the only owner now.
  await setMemberRole(ACME, BIA, 'member');

  await confirm(dialog).click();

  await expect(dialog.getByRole('alert')).toContainText(
    `Não foi possível sair da organização${LAST_OWNER}`,
  );
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(DANGER);
  expect(await membersOfAcme()).toContain(ANA);
  expect(await violationsOf(page)).toEqual([]);
});

test('cancelling in the dialog changes nothing', async ({ page }) => {
  await addMember(ACME, BIA, 'member');
  const dialog = await askToLeave(page, BIA);

  await dialog.getByRole('button', { name: 'Cancelar', exact: true }).click();

  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(DANGER);
  // The focus goes back to the button that opened the dialog.
  await expect(
    dangerCard(page, LEAVE).getByRole('button', { name: LEAVE }),
  ).toBeFocused();
  expect(await membersOfAcme()).toContain(BIA);
});

test('with the API down, the dialog shows the error and stays open', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  const dialog = await askToLeave(page, BIA);
  await setApiState('offline');

  await confirm(dialog).click();

  await expect(dialog.getByRole('alert')).toContainText(
    'Algo deu errado. Tente de novo.',
  );
  await expect(dialog).toBeVisible();
  await setApiState('ok');
  expect(await membersOfAcme()).toContain(BIA);
});

for (const role of ['member', 'admin'] as const) {
  test(`a ${role} sees only the card of leaving`, async ({ page }) => {
    await addMember(ACME, BIA, role);

    await openDanger(page, BIA);

    await expect(dangerCard(page, LEAVE)).toBeVisible();
    await expect(
      main(page).getByRole('region').filter({ visible: true }),
    ).toHaveCount(1);
    await expect(
      main(page).getByRole('heading', {
        level: 2,
        name: 'Transferir a propriedade',
      }),
    ).toHaveCount(0);
    await expect(
      main(page).getByRole('heading', {
        level: 2,
        name: 'Excluir a organização',
      }),
    ).toHaveCount(0);
  });
}
