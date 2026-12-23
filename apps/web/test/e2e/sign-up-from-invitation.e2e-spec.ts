import { expect, type Page, test } from '@playwright/test';
import {
  accountName,
  BIA,
  cancelInvitations,
  EDU,
  EDU_PASSWORD,
  email,
  emailsTo,
  field,
  formAlert,
  header,
  invitationRegisterPath,
  invite,
  main,
  makeInvitationPreviewsUnavailable,
  membersOfAcme,
  password,
  resetAuth,
  setApiState,
  submit,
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

const createAccount = (page: Page) =>
  main(page).getByRole('button', { name: 'Criar conta' });

const retry = (page: Page) =>
  main(page).getByRole('link', { name: 'Tentar de novo' });

/** Opens the sign-up of a new invitation to `to`. Returns the page of its link. */
async function openSignUp(page: Page, to = EDU) {
  const link = await invite(to);
  await page.goto(invitationRegisterPath(link));
  await expect(main(page)).toContainText('Crie sua conta para entrar na Acme');
  return link;
}

test.describe('signing up from an invitation', () => {
  test('from the page of the link, joins the organization with the email verified', async ({
    page,
  }) => {
    await page.goto(await invite(EDU));
    await expect(main(page)).toContainText(
      `Entre ou crie uma conta com ${EDU} para aceitar`,
    );

    await main(page).getByRole('link', { name: 'Criar conta' }).click();

    await expect(main(page)).toContainText(
      'Crie sua conta para entrar na Acme',
    );
    await expect(email(page)).toHaveValue(EDU);
    await expect(email(page)).not.toBeEditable();
    await expect(field(page, 'Nome da organização')).toHaveCount(0);
    await accountName(page).fill('Edu Lima');
    await password(page).fill(EDU_PASSWORD);
    await createAccount(page).click();

    await expect(page).toHaveURL(/\/account$/);
    await expect(visibleText(page, 'Você entrou na Acme')).toBeVisible();
    await expect(header(page)).toContainText(EDU);
    await expect(
      main(page).getByText('Email não verificado', { exact: true }),
    ).toHaveCount(0);
    expect(await membersOfAcme()).toContain(EDU);
    expect(await emailsTo(EDU, 'email-verification')).toEqual([]);
  });

  test('an invitation no longer valid shows no form', async ({ page }) => {
    const link = await invite(EDU);
    await cancelInvitations();

    await page.goto(invitationRegisterPath(link));

    await expect(main(page)).toContainText('Este convite não vale mais');
    await expect(main(page)).toContainText('Peça um novo a quem convidou.');
    await expect(createAccount(page)).toHaveCount(0);
  });

  test('CA-33: with the API down, shows the invitation unavailable and retries', async ({
    page,
  }) => {
    const path = invitationRegisterPath(await invite(EDU));
    await makeInvitationPreviewsUnavailable(true);

    await page.goto(path);

    await expect(main(page)).toContainText(
      'Não foi possível carregar o convite agora.',
    );
    await expect(main(page)).toContainText('Tente de novo em instantes.');
    await expect(retry(page)).toHaveAttribute('href', path);
    await expect(page.getByText('Algo deu errado')).toHaveCount(0);
    await expect(createAccount(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);

    await makeInvitationPreviewsUnavailable(false);
    await retry(page).click();

    await expect(main(page)).toContainText(
      'Crie sua conta para entrar na Acme',
    );
    await expect(retry(page)).toHaveCount(0);
  });

  test('an email with an account goes to the login, and back to the invitation', async ({
    page,
  }) => {
    const link = await openSignUp(page, BIA);

    await accountName(page).fill('Bia Rocha');
    await password(page).fill(EDU_PASSWORD);
    await createAccount(page).click();
    await expect(formAlert(page)).toContainText(
      'Já existe uma conta com este email',
    );
    await formAlert(page).getByRole('link', { name: 'Entrar' }).click();

    await expect(page).toHaveURL(/^[^?]+\/login\?/);
    await expect(email(page)).toHaveValue(BIA);
    await password(page).fill('senha-da-bia-123');
    await submit(page).click();
    await expect(page).toHaveURL(link);
  });

  test('is served with no referrer, so the token does not leak', async ({
    page,
  }) => {
    const path = invitationRegisterPath(await invite(EDU));

    for (const opened of [
      path,
      path.replace('/register', '/register/invitation'),
    ]) {
      const response = await page.goto(opened);
      expect(response?.headers()['referrer-policy']).toBe('no-referrer');
    }
  });

  // Under `no-referrer`, a form posted without JavaScript carries
  // `Origin: null`, which the Server Action refuses.
  test('the sign-up without an invitation keeps its referrer', async ({
    page,
  }) => {
    const response = await page.goto('/register');

    expect(response?.headers()['referrer-policy']).toBeUndefined();
  });
});

test.describe('accessibility', () => {
  test('the sign-up from an invitation has no violation', async ({ page }) => {
    await openSignUp(page);

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the sign-up from an invitation has no violation with the errors of the fields', async ({
    page,
  }) => {
    await openSignUp(page);
    await createAccount(page).click();
    await expect(formAlert(page)).toBeFocused();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the sign-up from an invitation has no violation with the error of the form', async ({
    page,
  }) => {
    await openSignUp(page, BIA);
    await accountName(page).fill('Bia Rocha');
    await password(page).fill(EDU_PASSWORD);
    await createAccount(page).click();
    await expect(formAlert(page)).toContainText('Já existe uma conta');

    expect(await violationsOf(page)).toEqual([]);
  });
});
