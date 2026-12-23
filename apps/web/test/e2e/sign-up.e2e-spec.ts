import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  accountName,
  activeOrganization,
  addMember,
  ANA,
  CARLA,
  CARLA_PASSWORD,
  email,
  emailsTo,
  field,
  fieldError,
  fieldHref,
  fillLogin,
  fillSignUp,
  formAlert,
  header,
  main,
  password,
  readAuth,
  refuseNextLogin,
  requestsTo,
  resetAuth,
  sessionCookie,
  setApiState,
  signedOutView,
  signIn,
  signInWithForm,
  signOut,
  signUp,
  signUpSubmit,
  signUpWithoutOrganization,
  verificationLink,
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

const unverifiedBadge = (page: Page) =>
  main(page).getByText('Email não verificado', { exact: true });
const confirm = (page: Page) =>
  page.getByRole('button', { name: 'Confirmar email' });
const resend = (page: Page) => page.getByRole('button', { name: 'Reenviar' });
async function signOutOfPage(page: Page) {
  await signOut(page);
  await expect(signedOutView(page)).toBeVisible();
}

const verifications = () => requestsTo('/api/v1/auth/email/verify');

// (09-primeiros-passos) Where Carla, the owner of the organization of her
// sign-up, goes once her email is confirmed.
const GETTING_STARTED = '/getting-started?step=organization';

test.describe('signing up', () => {
  test('CA-22 (005-conta-redesign): asks for the name and not the organization, which is "Minha organização"', async ({
    page,
  }) => {
    await page.goto('/register');

    await expect(field(page, 'Nome da organização')).toHaveCount(0);
    await accountName(page).fill('Ana Souza');
    await email(page).fill(CARLA);
    await password(page).fill(CARLA_PASSWORD);
    await signUpSubmit(page).click();

    await expect(page).toHaveURL('/account');
    // The fake API keeps no body: the organization it made is the proof
    // that no `organizationName` was sent.
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Minha organização',
    );
    await expect(header(page)).toContainText(CARLA);
    expect(
      (await readAuth()).memberships.filter(({ email }) => email === CARLA),
    ).toEqual([expect.objectContaining({ role: 'owner' })]);
  });

  test('creates the account and signs in', async ({ page, context }) => {
    await page.goto('/register');

    await fillSignUp(page);

    await expect(page).toHaveURL('/account');
    await expect(header(page)).toContainText(CARLA);
    await expect(unverifiedBadge(page)).toBeVisible();
    expect(await sessionCookie(context)).toBeDefined();
    expect(await emailsTo(CARLA, 'email-verification')).toHaveLength(1);
  });

  test('has its page', async ({ page }) => {
    await page.goto('/register');

    await expect(page).toHaveURL('/register');
    await expect(
      page.getByRole('heading', { name: 'Criar conta' }),
    ).toBeVisible();
  });

  test('tells an email that already has an account, keeping all but the password', async ({
    page,
  }) => {
    await page.goto('/register');

    await fillSignUp(page, { account: ANA });

    await expect(formAlert(page)).toContainText(
      'Já existe uma conta com este email',
    );
    await expect(formAlert(page)).toBeFocused();
    await expect(
      formAlert(page).getByRole('link', { name: 'Entrar' }),
    ).toHaveAttribute('href', '/login');
    await expect(accountName(page)).toHaveValue('Carla Dias');
    await expect(email(page)).toHaveValue(ANA);
    await expect(password(page)).toHaveValue('');
    await expect(page).toHaveURL('/register');
  });

  test('points at a short password when leaving the field', async ({
    page,
  }) => {
    await page.goto('/register');

    await password(page).fill('curta');
    // Back to the field before it: the next one is the submit button, which
    // checks nothing on its own.
    await password(page).press('Shift+Tab');

    await expect(fieldError(page, 'Senha')).toHaveText(
      'Use pelo menos 12 caracteres',
    );
    await expect(password(page)).toHaveAttribute('aria-invalid', 'true');
    // Only the field: the alert lists the fields after an attempt to submit.
    await expect(formAlert(page)).toHaveCount(0);
  });

  test('lists the invalid fields, without a call to the API', async ({
    page,
  }) => {
    await page.goto('/register');
    await password(page).fill('curta');

    await signUpSubmit(page).click();

    await expect(formAlert(page)).toBeFocused();
    await expect(
      formAlert(page).getByRole('link', { name: 'Email: Informe seu email' }),
    ).toHaveAttribute('href', await fieldHref(page, 'Email'));
    await expect(
      formAlert(page).getByRole('link', {
        name: 'Senha: Use pelo menos 12 caracteres',
      }),
    ).toBeVisible();
    await expect(
      formAlert(page).getByRole('link', { name: 'Nome: Informe o seu nome' }),
    ).toHaveAttribute('href', await fieldHref(page, 'Nome'));
    await expect(fieldError(page, 'Nome')).toHaveText('Informe o seu nome');
    expect(await requestsTo('/api/v1/auth/register')).toHaveLength(0);
  });

  test('goes to the login when only the sign-in fails', async ({ page }) => {
    await page.goto('/register');
    await refuseNextLogin();

    await fillSignUp(page, { account: 'davi@example.com' });

    await expect(page).toHaveURL('/login?notice=registered');
    await expect(
      visibleText(page, 'Conta criada. Entre com sua senha'),
    ).toBeVisible();

    await fillLogin(page, 'davi@example.com', CARLA_PASSWORD);

    await expect(page).toHaveURL('/account');
    await expect(header(page)).toContainText('davi@example.com');
  });

  test('who is signed in does not see it', async ({ page }) => {
    await signIn(page);

    await page.goto('/register');

    await expect(page).toHaveURL('/account');
  });

  test('over another session, ends it', async ({ page, context }) => {
    // The form of a tab opened before the session existed.
    await page.goto('/register');
    const otherTab = await context.newPage();
    await signIn(otherTab, ANA);

    await fillSignUp(page);

    await expect(header(page)).toContainText(CARLA);
    expect((await readAuth()).sessions).toEqual([
      { email: ANA, ended: true },
      { email: CARLA, ended: false },
    ]);
  });

  test('an account that already exists leaves the other session as it was', async ({
    page,
    context,
  }) => {
    await page.goto('/register');
    const otherTab = await context.newPage();
    await signIn(otherTab, ANA);

    await fillSignUp(page, { account: ANA });

    await expect(formAlert(page)).toContainText('Já existe uma conta');
    expect((await readAuth()).sessions).toEqual([{ email: ANA, ended: false }]);
  });

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('an error of the API shows in its field and in the alert', async ({
      page,
    }) => {
      await page.goto('/register');

      await fillSignUp(page, { name: '   ' });

      await expect(fieldError(page, 'Nome')).toHaveText(
        'Use um nome de 1 a 100 caracteres',
      );
      await expect(
        formAlert(page).getByRole('link', { name: /^Nome: / }),
      ).toHaveAttribute('href', await fieldHref(page, 'Nome'));
      await expect(email(page)).toHaveValue(CARLA);
      expect(await requestsTo('/api/v1/auth/register')).toHaveLength(1);
    });

    test('creates the account and signs in', async ({ page, context }) => {
      await page.goto('/register');

      await fillSignUp(page);

      await expect(page).toHaveURL('/account');
      expect(await sessionCookie(context)).toBeDefined();
    });
  });
});

test.describe('confirming the email', () => {
  test('opening the link confirms nothing by itself', async ({ page }) => {
    await signUp(page);

    await page.goto(await verificationLink());

    await expect(confirm(page)).toBeVisible();
    expect(await verifications()).toHaveLength(0);

    await page.goto('/account');

    await expect(unverifiedBadge(page)).toBeVisible();
  });

  test('the click confirms it, and goes to the account', async ({ page }) => {
    // (09-primeiros-passos) A member of the active organization, as CA-56:
    // the owner goes to the getting started.
    await signUpWithoutOrganization(page);
    await addMember(FAKE_ORGANIZATION.id, CARLA, 'member');
    await page.goto(await verificationLink());

    await confirm(page).click();

    await expect(page).toHaveURL('/account');
    await expect(visibleText(page, 'Email confirmado')).toBeVisible();
    await expect(main(page).getByText(CARLA)).toBeVisible();
    await expect(unverifiedBadge(page)).toHaveCount(0);
    await expect(resend(page)).toHaveCount(0);
  });

  test('without a session, tells it and links to the login', async ({
    page,
  }) => {
    await signUp(page);
    await signOutOfPage(page);
    await page.goto(await verificationLink());

    await confirm(page).click();

    await expect(visibleText(page, 'Email confirmado')).toBeVisible();
    await expect(
      main(page).getByRole('link', { name: 'Entrar' }),
    ).toHaveAttribute('href', '/login');

    await signInWithForm(page, CARLA);

    await expect(unverifiedBadge(page)).toHaveCount(0);
  });

  test('a link already used is of no use', async ({ page }) => {
    await signUp(page);
    const link = await verificationLink();
    await page.goto(link);
    await confirm(page).click();
    await expect(page).toHaveURL(GETTING_STARTED);

    await page.goto(link);
    await confirm(page).click();

    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();
    // Nothing to send: the email of the account is verified.
    await expect(
      main(page).getByText('O email da sua conta já está confirmado.'),
    ).toBeVisible();
    await expect(resend(page)).toHaveCount(0);
  });

  test('the link of another account does not speak for the one signed in', async ({
    page,
    context,
  }) => {
    await signUp(page);
    const link = await verificationLink();
    await signOutOfPage(page);
    await signIn(page, ANA);

    await page.goto(link);
    await confirm(page).click();

    await expect(visibleText(page, 'Email confirmado')).toBeVisible();
    await expect(page).toHaveURL(link);
    await expect(
      main(page).getByRole('link', { name: 'Ir para a sua conta' }),
    ).toHaveAttribute('href', '/account');
    expect(await sessionCookie(context)).toBeDefined();
  });

  test('a link of no use, without a session, sends to the login', async ({
    page,
  }) => {
    await page.goto('/verify-email?token=unknown');

    await confirm(page).click();

    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();
    await expect(
      main(page).getByRole('link', { name: 'Entre para pedir outro link' }),
    ).toHaveAttribute('href', '/login');
    await expect(resend(page)).toHaveCount(0);
  });

  test('a link with no token is of no use, with no call to the API', async ({
    page,
  }) => {
    await page.goto('/verify-email');

    await confirm(page).click();

    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();
    expect(await verifications()).toHaveLength(0);
  });

  test('tells when the API is down, and the link still works afterwards', async ({
    page,
  }) => {
    await signUp(page);
    await page.goto(await verificationLink());
    await setApiState('offline');

    await confirm(page).click();

    await expect(
      visibleText(page, 'Não foi possível confirmar o email'),
    ).toBeVisible();

    await setApiState('ok');
    await confirm(page).click();

    await expect(page).toHaveURL(GETTING_STARTED);
  });

  test('the page of the link does not tell where the browser came from', async ({
    page,
  }) => {
    const linkPage = await page.goto('/verify-email?token=any');

    expect(linkPage?.headers()['referrer-policy']).toBe('no-referrer');

    const otherPage = await page.goto('/login');

    expect(otherPage?.headers()['referrer-policy']).toBeUndefined();
  });

  test('the notice of the account only shows for a verified email', async ({
    page,
  }) => {
    await signUp(page);

    await page.goto('/account?notice=email-verified');

    await expect(unverifiedBadge(page)).toBeVisible();
    await expect(visibleText(page, 'Email confirmado')).toHaveCount(0);
  });
});

test.describe('asking for another link', () => {
  test('sends a new one, and the one before stops working', async ({
    page,
  }) => {
    await signUp(page);
    const firstLink = await verificationLink();

    await resend(page).click();

    await expect(
      visibleText(page, 'Enviamos um novo link para o seu email.'),
    ).toBeVisible();
    expect(await emailsTo(CARLA, 'email-verification')).toHaveLength(2);

    await page.goto(firstLink);
    await confirm(page).click();

    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();

    // With a session, the page of the link asks for another one too.
    await resend(page).click();

    await expect(
      visibleText(page, 'Enviamos um novo link para o seu email.'),
    ).toBeVisible();
    expect(await emailsTo(CARLA, 'email-verification')).toHaveLength(3);

    await page.goto(await verificationLink());
    await confirm(page).click();

    await expect(page).toHaveURL(GETTING_STARTED);
  });

  test('tells who asked for too many', async ({ page }) => {
    await signUp(page);
    for (let asked = 0; asked < 3; asked += 1) {
      await page.goto('/account');
      await resend(page).click();
      await expect(
        visibleText(page, 'Enviamos um novo link para o seu email.'),
      ).toBeVisible();
    }
    await page.goto('/account');

    await resend(page).click();

    await expect(
      visibleText(page, 'Aguarde alguns minutos para pedir outro link.'),
    ).toBeVisible();
    await expect(resend(page)).toBeVisible();
  });

  test('a session the API refuses goes to the login', async ({ page }) => {
    await signUp(page);
    // The API forgets the session: the cookie still holds its token.
    await resetAuth();

    await resend(page).click();

    // The action drops the cookie itself.
    await expect(page).toHaveURL('/login?next=%2Faccount');
  });
});

test.describe('accessibility', () => {
  test('the sign-up page has no violation', async ({ page }) => {
    await page.goto('/register');

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the sign-up page has no violation with the errors of the fields', async ({
    page,
  }) => {
    await page.goto('/register');
    await signUpSubmit(page).click();
    await expect(formAlert(page)).toBeFocused();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the sign-up page has no violation with the error of the form', async ({
    page,
  }) => {
    await page.goto('/register');
    await fillSignUp(page, { account: ANA });
    await expect(formAlert(page)).toContainText('Já existe uma conta');

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page of the link has no violation', async ({ page }) => {
    await page.goto('/verify-email?token=any');
    await expect(confirm(page)).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the page of the link has no violation with a link of no use', async ({
    page,
  }) => {
    await page.goto('/verify-email?token=unknown');
    await confirm(page).click();
    await expect(visibleText(page, 'Este link não vale mais')).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });

  test('the account has no violation with an email to verify', async ({
    page,
  }) => {
    await signUp(page);
    await expect(resend(page)).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });
});
