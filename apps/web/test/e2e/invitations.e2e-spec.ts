import { expect, type Page, test } from '@playwright/test';
import {
  ANA,
  BIA,
  cancelInvitations,
  email,
  invite,
  limitInvitationPreviews,
  main,
  makeInvitationPreviewsUnavailable,
  membersOfAcme,
  password,
  requestsTo,
  resetAuth,
  sessionCookie,
  setApiState,
  signIn,
  submit,
  unverifyEmail,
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

const INVITED = 'Você foi convidado para Acme como membro';
const NO_LONGER_VALID = 'Este convite não vale mais';
const ACCEPT_PATH = '/api/v1/organizations/invitations/accept';

const accept = (page: Page) =>
  page.getByRole('button', { name: 'Aceitar convite' });
const signInLink = (page: Page) =>
  main(page).getByRole('link', { name: 'Entrar' });
const signOutAndContinue = (page: Page) =>
  page.getByRole('button', { name: 'Sair e continuar' });

const retry = (page: Page) =>
  main(page).getByRole('link', { name: 'Tentar de novo' });

/** Signs in as `account`, then opens the link of a new invitation to bia. */
async function openSignedIn(page: Page, account: string = BIA) {
  await signIn(page, account);
  const link = await invite();
  await page.goto(link);
  return link;
}

test.describe('the page of the link of an invitation', () => {
  test('without a session, tells the organization and the role, and offers to sign in', async ({
    page,
  }) => {
    await page.goto(await invite());

    await expect(main(page)).toContainText(INVITED);
    await expect(main(page)).toContainText(
      `Entre ou crie uma conta com ${BIA} para aceitar`,
    );
    await expect(signInLink(page)).toBeVisible();
    await expect(accept(page)).toHaveCount(0);
    expect(await membersOfAcme()).not.toContain(BIA);
  });

  test('signs in with the email of the invitation in place, comes back and accepts', async ({
    page,
  }) => {
    const link = await invite();
    await page.goto(link);

    await signInLink(page).click();

    await expect(page).toHaveURL(/^[^?]+\/login\?/);
    await expect(email(page)).toHaveValue(BIA);
    await password(page).fill('senha-da-bia-123');
    await submit(page).click();
    await expect(page).toHaveURL(link);
    await accept(page).click();
    await expect(page).toHaveURL(/\/account\?notice=invitation-accepted/);
    await expect(visibleText(page, 'Você entrou na Acme')).toBeVisible();
    expect(await membersOfAcme()).toContain(BIA);
  });

  test('signed in, accepts nothing by itself', async ({ page }) => {
    await openSignedIn(page);

    await expect(main(page)).toContainText(INVITED);
    await expect(accept(page)).toBeVisible();
    expect(await requestsTo(ACCEPT_PATH)).toEqual([]);
    expect(await membersOfAcme()).not.toContain(BIA);
  });

  test('signed in with another account, signs out and comes back to it', async ({
    page,
    context,
  }) => {
    const link = await openSignedIn(page, ANA);

    await expect(main(page)).toContainText(
      `Este convite é para ${BIA}, e você entrou como ${ANA}.`,
    );
    await expect(accept(page)).toHaveCount(0);
    await signOutAndContinue(page).click();

    await expect(page).toHaveURL(link);
    await expect(signInLink(page)).toBeVisible();
    // The page is outside the shell: nothing in sight names ana any more.
    await expect(page.getByText(ANA).filter({ visible: true })).toHaveCount(0);
    expect(await sessionCookie(context)).toBeUndefined();
  });

  test('a cancelled invitation is no longer valid', async ({ page }) => {
    const link = await invite();
    await cancelInvitations();

    await page.goto(link);

    await expect(main(page)).toContainText(NO_LONGER_VALID);
    await expect(main(page)).toContainText('Peça um novo a quem convidou.');
    await expect(accept(page)).toHaveCount(0);
  });

  test('an invitation is accepted once', async ({ page }) => {
    const link = await openSignedIn(page);
    await accept(page).click();
    await expect(page).toHaveURL(/\/account/);

    await page.goto(link);

    await expect(main(page)).toContainText(NO_LONGER_VALID);
    await expect(accept(page)).toHaveCount(0);
  });

  test('accepting verifies the email of the account', async ({ page }) => {
    await unverifyEmail(BIA);
    await openSignedIn(page);

    await accept(page).click();

    await expect(visibleText(page, 'Você entrou na Acme')).toBeVisible();
    await expect(main(page)).not.toContainText('Email não verificado');
  });

  test('an invitation cancelled after the page opened goes back to tell it', async ({
    page,
  }) => {
    await openSignedIn(page);
    await cancelInvitations();

    await accept(page).click();

    await expect(main(page)).toContainText(NO_LONGER_VALID);
    expect(await membersOfAcme()).not.toContain(BIA);
  });

  test('asks to wait when the API limits the previews', async ({ page }) => {
    const link = await invite();
    await limitInvitationPreviews();

    await page.goto(link);

    await expect(main(page)).toContainText(
      'Muitas tentativas. Aguarde um minuto e tente de novo.',
    );
    await expect(signInLink(page)).toHaveCount(0);
  });

  test('CA-33: with the API down, shows the invitation unavailable and retries', async ({
    page,
  }) => {
    const link = await invite();
    await makeInvitationPreviewsUnavailable(true);

    await page.goto(link);

    await expect(main(page)).toContainText(
      'Não foi possível carregar o convite agora.',
    );
    await expect(main(page)).toContainText('Tente de novo em instantes.');
    await expect(retry(page)).toHaveAttribute('href', link);
    await expect(page.getByText('Algo deu errado')).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);

    await makeInvitationPreviewsUnavailable(false);
    await retry(page).click();

    await expect(main(page)).toContainText(INVITED);
    await expect(retry(page)).toHaveCount(0);
  });

  test('CA-33: with the API down and a session, shows the invitation unavailable', async ({
    page,
  }) => {
    await signIn(page, BIA);
    const link = await invite();
    await setApiState('offline');

    await page.goto(link);

    await expect(main(page)).toContainText(
      'Não foi possível carregar o convite agora.',
    );
    await expect(page.getByText('Algo deu errado')).toHaveCount(0);

    await setApiState('ok');
    await retry(page).click();

    await expect(accept(page)).toBeVisible();
  });

  test('tells when the API does not answer the acceptance', async ({
    page,
  }) => {
    await openSignedIn(page);
    await setApiState('offline');

    await accept(page).click();

    await expect(
      visibleText(page, 'Não foi possível aceitar o convite'),
    ).toBeVisible();
  });

  test('the account page tells nothing of an organization it is not a member of', async ({
    page,
  }) => {
    await signIn(page, BIA);

    await page.goto(
      '/account?notice=invitation-accepted&organization=0198c0de-0000-7000-8000-000000000010',
    );

    await expect(main(page)).toContainText(BIA);
    await expect(main(page)).not.toContainText('Você entrou na');
  });

  test('is served with no referrer, so the token does not leak', async ({
    page,
  }) => {
    const response = await page.goto(await invite());

    expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  });
});

test.describe('accessibility', () => {
  test('the page has no violation without a session', async ({ page }) => {
    await page.goto(await invite());
    await expect(signInLink(page)).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page has no violation with the account of the invitation', async ({
    page,
  }) => {
    await openSignedIn(page);
    await expect(accept(page)).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page has no violation with another account', async ({ page }) => {
    await openSignedIn(page, ANA);
    await expect(signOutAndContinue(page)).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page has no violation with an invitation no longer valid', async ({
    page,
  }) => {
    await page.goto('/accept-invitation?token=unknown');
    await expect(main(page)).toContainText(NO_LONGER_VALID);

    expect(await violationsOf(page)).toEqual([]);
  });
});
