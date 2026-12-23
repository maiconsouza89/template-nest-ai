import { expect, type Page, test } from '@playwright/test';
import {
  accountName,
  activeOrganization,
  ANA,
  CARLA,
  CARLA_PASSWORD,
  email,
  emailsTo,
  field,
  fieldError,
  fieldHref,
  fillSignUp,
  formAlert,
  header,
  main,
  password,
  readAuth,
  requestsTo,
  resetAuth,
  sessionCookie,
  setApiState,
  signUp,
  signUpSubmit,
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
