import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  EDU,
  email,
  invitationRegisterPath,
  invite,
  main,
  password,
  requestResetLink,
  resetAuth,
  resetLink,
  setApiState,
  submit,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const BRAND_TITLE = 'O que o time precisa fazer, num lugar só.';

/** The brand panel, the left half of an account page on a computer. */
const brandPanel = (page: Page) =>
  page.getByRole('complementary', { name: BRAND_TITLE });

/** The box of `locator`, which has to be on the page. */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box!;
}

/** Each account page, by the path that opens it and its heading. */
const ACCOUNT_PAGES: {
  name: string;
  heading: string;
  path: () => Promise<string>;
  /** Whether `account-a11y.e2e-spec.ts` reads it with axe, at 1440px. */
  readElsewhere?: boolean;
}[] = [
  { name: 'login', heading: 'Entrar', path: async () => '/login' },
  {
    name: 'sign-up',
    heading: 'Criar conta',
    path: async () => '/register',
    readElsewhere: true,
  },
  {
    name: 'sign-up from an invitation',
    heading: 'Criar conta',
    path: async () => invitationRegisterPath(await invite(EDU)),
    readElsewhere: true,
  },
  {
    name: 'forgot password',
    heading: 'Esqueci a senha',
    path: async () => '/forgot-password',
  },
  {
    name: 'reset password',
    heading: 'Crie uma senha nova',
    path: async () => {
      await requestResetLink();
      return resetLink();
    },
  },
  {
    name: 'verify email',
    heading: 'Confirme o email da sua conta',
    path: async () => '/verify-email?token=unknown',
  },
  {
    name: 'accept invitation',
    heading: 'Convite para uma organização',
    path: async () => invite(),
  },
];

test.describe('on a computer', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('CA-27 the login in two halves: the brand on the left, the form on the right', async ({
    page,
  }) => {
    await page.goto('/login');

    const brand = brandPanel(page);
    await expect(brand).toBeVisible();
    await expect(brand.getByRole('link', { name: 'Andaime' })).toBeVisible();
    await expect(brand.getByText(BRAND_TITLE, { exact: true })).toBeVisible();
    const brandBox = await boxOf(brand);
    expect(brandBox.x).toBe(0);
    expect(brandBox.width).toBe(720);

    const top = page.getByRole('banner');
    await expect(top).toContainText('Não tem conta? Criar conta');
    const signUp = top.getByRole('link', { name: 'Criar conta' });
    await expect(signUp).toHaveAttribute('href', '/register');
    const heading = main(page).getByRole('heading', { name: 'Entrar' });
    await expect(heading).toBeVisible();
    await expect(submit(page)).toBeVisible();

    const [signUpBox, headingBox] = await Promise.all([
      boxOf(signUp),
      boxOf(heading),
    ]);
    expect(signUpBox.x).toBeGreaterThanOrEqual(720);
    expect(headingBox.x).toBeGreaterThanOrEqual(720);
    expect(signUpBox.y + signUpBox.height).toBeLessThan(headingBox.y);
  });

  test('CA-29 each of the seven account pages: the brand panel on the left, its content on the right', async ({
    page,
  }) => {
    for (const { name, heading, path, readElsewhere } of ACCOUNT_PAGES) {
      await test.step(name, async () => {
        await page.goto(await path());

        const brand = brandPanel(page);
        await expect(brand).toBeVisible();
        const title = main(page).getByRole('heading', {
          name: heading,
          level: 1,
        });
        await expect(title).toBeVisible();
        const [brandBox, titleBox] = await Promise.all([
          boxOf(brand),
          boxOf(title),
        ]);
        expect(brandBox.x).toBe(0);
        expect(titleBox.x).toBeGreaterThanOrEqual(brandBox.x + brandBox.width);
        if (!readElsewhere) expect(await violationsOf(page)).toEqual([]);
      });
    }
  });

  test('CA-30 "Esqueci a senha" on the line of the label Senha, at the right of the field', async ({
    page,
  }) => {
    await page.goto('/login');

    const label = main(page)
      .locator('label')
      .filter({ hasText: /^Senha$/ });
    const forgot = main(page).getByRole('link', { name: 'Esqueci a senha' });
    await expect(forgot).toHaveAttribute('href', '/forgot-password');
    const [labelBox, forgotBox, fieldBox] = await Promise.all([
      boxOf(label),
      boxOf(forgot),
      boxOf(
        page.locator('[data-slot="input-group"]').filter({
          has: password(page),
        }),
      ),
    ]);
    // The same line: the two boxes cross on the vertical.
    expect(forgotBox.y).toBeLessThan(labelBox.y + labelBox.height);
    expect(labelBox.y).toBeLessThan(forgotBox.y + forgotBox.height);
    expect(forgotBox.x).toBeGreaterThan(labelBox.x + labelBox.width);
    expect(forgotBox.x + forgotBox.width).toBeCloseTo(
      fieldBox.x + fieldBox.width,
      0,
    );
    // Above the field, not under the button as before.
    expect(forgotBox.y + forgotBox.height).toBeLessThanOrEqual(fieldBox.y);
  });

  test('CA-31 "Entrar" 44px tall and as wide as the fields', async ({
    page,
  }) => {
    await page.goto('/login');

    const [buttonBox, emailBox] = await Promise.all([
      boxOf(submit(page)),
      boxOf(email(page)),
    ]);
    expect(buttonBox.height).toBeCloseTo(44, 0);
    expect(emailBox.height).toBeCloseTo(44, 0);
    expect(buttonBox.width).toBeCloseTo(emailBox.width, 0);
    expect(buttonBox.x).toBeCloseTo(emailBox.x, 0);
  });
});

test.describe('in a narrow window', () => {
  test.use({ viewport: { width: 800, height: 900 } });

  test('CA-28 the login with no brand panel: the logo and the form', async ({
    page,
  }) => {
    await page.goto('/login');

    await expect(brandPanel(page)).toHaveCount(0);
    await expect(
      page.getByText(BRAND_TITLE, { exact: true }),
    ).not.toBeVisible();
    const logo = page.getByRole('banner').getByRole('link', {
      name: 'Andaime',
    });
    await expect(logo).toBeVisible();
    await expect(
      main(page).getByRole('heading', { name: 'Entrar' }),
    ).toBeVisible();
    await expect(email(page)).toBeVisible();
    await expect(password(page)).toBeVisible();
    await expect(submit(page)).toBeVisible();
    await expect(
      page.getByRole('banner').getByRole('link', { name: 'Criar conta' }),
    ).toBeVisible();
  });

  test('the seven account pages have no violations', async ({ page }) => {
    for (const { name, heading, path } of ACCOUNT_PAGES) {
      await test.step(name, async () => {
        await page.goto(await path());

        await expect(
          main(page).getByRole('heading', { name: heading, level: 1 }),
        ).toBeVisible();
        expect(await violationsOf(page)).toEqual([]);
      });
    }
  });
});
