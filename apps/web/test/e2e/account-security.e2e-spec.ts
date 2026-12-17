import {
  type Browser,
  expect,
  type Locator,
  type Page,
  test,
} from '@playwright/test';
import {
  ANA,
  clickUntilVisible,
  emailsTo,
  endSessionBehind,
  field,
  fieldError,
  fillLogin,
  formAlert,
  main,
  minutesAgo,
  openOtherSession,
  type OtherSessionOptions,
  readSessions,
  requestsTo,
  resetAuth,
  sessionCookie,
  setApiState,
  signIn,
  signInWithoutJavaScript,
  signOut,
  storeTheme,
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

const SECURITY = '/account/security';
const NEW_PASSWORD = 'uma-senha-nova-da-ana';
const NO_SCRIPT = 'Para gerenciar a conta, ligue o JavaScript do navegador.';
const CHANGED = 'Senha alterada';
const ENDED = 'Sessão encerrada';
const OTHERS_ENDED = 'Outras sessões encerradas';
const CHROME_ON_WINDOWS = { browser: 'Chrome', os: 'Windows' } as const;

const currentPassword = (page: Page) => field(page, 'Senha atual');
const newPassword = (page: Page) => field(page, 'Nova senha');
const confirmation = (page: Page) => field(page, 'Confirmar nova senha');
const changePassword = (page: Page) =>
  main(page).getByRole('button', { name: 'Alterar senha' });

const sessionList = (page: Page) =>
  main(page).getByRole('list', { name: 'Sessões ativas' });
const sessionRows = (page: Page) => sessionList(page).getByRole('listitem');
const sessionRow = (page: Page, label: string) =>
  sessionRows(page).filter({ hasText: label });
const endButton = (row: Locator) =>
  row.getByRole('button', { name: 'Encerrar', exact: true });
const endOthersButton = (page: Page) =>
  main(page).getByRole('button', { name: 'Encerrar as outras', exact: true });

/** Fills the form of the password and submits it. */
async function fillPasswordForm(
  page: Page,
  {
    current = 'senha-da-ana-123',
    next = NEW_PASSWORD,
    confirmed = next,
  }: { current?: string; next?: string; confirmed?: string } = {},
) {
  await currentPassword(page).fill(current);
  await newPassword(page).fill(next);
  await confirmation(page).fill(confirmed);
  await changePassword(page).click();
}

/** Opens the dialog of `name` from `trigger`, once the page is hydrated. */
async function openDialog(page: Page, trigger: Locator, name: string) {
  const dialog = page.getByRole('alertdialog', { name });
  await clickUntilVisible(trigger, dialog);
  return dialog;
}

/** Opens the dialog that ends the session of the row of `label`. */
const openEndSessionDialog = (page: Page, label: string) =>
  openDialog(
    page,
    endButton(sessionRow(page, label)),
    `Encerrar a sessão do ${label}?`,
  );

/** Opens the dialog that ends the other sessions. */
const openEndOthersDialog = (page: Page) =>
  openDialog(page, endOthersButton(page), 'Encerrar as outras sessões?');

/** Signs ana in, with other sessions of `others`, and opens the tab. */
async function openSecurity(
  page: Page,
  ...others: OtherSessionOptions[]
): Promise<void> {
  await signIn(page);
  for (const other of others) await openOtherSession(ANA, other);
  await page.goto(SECURITY);
  await expect(
    page.getByRole('navigation', { name: 'Seções da conta' }),
  ).toBeVisible();
}

/** A browser of its own, signed in as ana through the form. Its page. */
async function anotherBrowser(browser: Browser): Promise<Page> {
  const other = await (await browser.newContext()).newPage();
  await signIn(other);
  return other;
}

test('CA-31 (005-conta-redesign): changes the password through the web', async ({
  page,
  context,
}) => {
  await openSecurity(page);
  const before = await sessionCookie(context);

  await fillPasswordForm(page);

  await expect(visibleText(page, CHANGED)).toBeVisible();
  await expect(page).toHaveURL(`${SECURITY}?notice=password-changed`);
  const after = await sessionCookie(context);
  expect(after?.value).toBeTruthy();
  expect(after?.value).not.toBe(before?.value);
  await page.reload();
  await expect(page).toHaveURL(`${SECURITY}?notice=password-changed`);
  await expect(sessionList(page)).toBeVisible();

  await signOut(page);
  await page.goto('/login');
  await fillLogin(page, ANA, NEW_PASSWORD);
  await expect(page).not.toHaveURL(/\/login/);
  expect(await emailsTo(ANA, 'password-changed')).toHaveLength(1);
});

test('CA-32 (005-conta-redesign): the wrong current password on the web', async ({
  page,
}) => {
  await openSecurity(page);

  await fillPasswordForm(page, { current: 'nao-e-a-senha-da-ana' });

  await expect(fieldError(page, 'Senha atual')).toHaveText(
    'Senha atual incorreta',
  );
  await expect(formAlert(page)).toContainText(
    'Corrija os campos para alterar a senha',
  );
  await expect(visibleText(page, CHANGED)).toHaveCount(0);
  await expect(page).toHaveURL(SECURITY);
});

test('CA-33 (005-conta-redesign): the sessions in the tab Security', async ({
  page,
}) => {
  await openSecurity(page, {
    ...CHROME_ON_WINDOWS,
    lastActiveAt: minutesAgo(5),
  });

  await expect(sessionRows(page)).toHaveCount(2);
  const first = sessionRows(page).first();
  await expect(first).toContainText('Esta sessão');
  await expect(first.getByRole('button')).toHaveCount(0);
  const second = sessionRows(page).nth(1);
  await expect(second).toContainText('Chrome no Windows');
  await expect(second).toContainText('há 5 minutos');
  await expect(endButton(second)).toBeVisible();
  await expect(endOthersButton(page)).toBeVisible();
});

test('CA-34 (005-conta-redesign): ends a session through the web', async ({
  page,
}) => {
  await openSecurity(page, CHROME_ON_WINDOWS);

  const dialog = await openEndSessionDialog(page, 'Chrome no Windows');
  await dialog.getByRole('button', { name: 'Encerrar sessão' }).click();

  await expect(visibleText(page, ENDED)).toBeVisible();
  await expect(page).toHaveURL(`${SECURITY}?notice=session-ended`);
  await expect(sessionRows(page)).toHaveCount(1);
  await expect(sessionRows(page)).toContainText('Esta sessão');
  await expect(endOthersButton(page)).toHaveCount(0);
});

test('CA-35 (005-conta-redesign): ends the other sessions through the web', async ({
  page,
}) => {
  await openSecurity(page, CHROME_ON_WINDOWS, {
    browser: 'Safari',
    os: 'iPhone',
  });
  await expect(sessionRows(page)).toHaveCount(3);

  const dialog = await openEndOthersDialog(page);
  await dialog.getByRole('button', { name: 'Encerrar as outras' }).click();

  await expect(visibleText(page, OTHERS_ENDED)).toBeVisible();
  await expect(page).toHaveURL(`${SECURITY}?notice=other-sessions-ended`);
  await expect(sessionRows(page)).toHaveCount(1);
  await expect(sessionRows(page)).toContainText('Esta sessão');
});

test.describe('the form of the password', () => {
  test('a different confirmation does not call the API', async ({ page }) => {
    await openSecurity(page);

    await fillPasswordForm(page, { confirmed: `${NEW_PASSWORD}-outra` });

    await expect(fieldError(page, 'Confirmar nova senha')).toHaveText(
      'As senhas não conferem',
    );
    await expect(formAlert(page)).toContainText(
      'Corrija os campos para alterar a senha',
    );
    expect(await requestsTo('/api/v1/users/me/password')).toEqual([]);
  });

  test('a new password of 11 characters is too short', async ({ page }) => {
    await openSecurity(page);

    await fillPasswordForm(page, { next: 'a'.repeat(11) });

    await expect(fieldError(page, 'Nova senha')).toHaveText(
      'Use pelo menos 12 caracteres',
    );
    expect(await requestsTo('/api/v1/users/me/password')).toEqual([]);
  });

  test('the empty fields ask to be filled', async ({ page }) => {
    await openSecurity(page);

    await changePassword(page).click();

    await expect(fieldError(page, 'Senha atual')).toHaveText(
      'Informe a senha atual',
    );
    await expect(fieldError(page, 'Nova senha')).toHaveText(
      'Crie uma senha nova',
    );
    await expect(fieldError(page, 'Confirmar nova senha')).toHaveText(
      'Confirme a senha nova',
    );
    expect(await requestsTo('/api/v1/users/me/password')).toEqual([]);
  });
});

test.describe('the sessions', () => {
  test('a session without a browser or a system is an unknown device', async ({
    page,
  }) => {
    await openSecurity(page, { browser: 'Chrome' });

    const row = sessionRows(page).nth(1);
    await expect(row).toContainText('Dispositivo desconhecido');
    await expect(row).not.toContainText('Chrome');

    const dialog = await openEndSessionDialog(page, 'Dispositivo desconhecido');
    await expect(dialog).toBeVisible();
  });

  test('a session that ended before the confirmation tells it ended', async ({
    page,
  }) => {
    await signIn(page);
    const { token } = await openOtherSession(ANA, CHROME_ON_WINDOWS);
    await page.goto(SECURITY);

    const dialog = await openEndSessionDialog(page, 'Chrome no Windows');
    await endSessionBehind(token);
    await dialog.getByRole('button', { name: 'Encerrar sessão' }).click();

    await expect(visibleText(page, ENDED)).toBeVisible();
    await expect(sessionRows(page)).toHaveCount(1);
  });

  test('the browser of the session ended goes to the login on its next page', async ({
    page,
    browser,
  }) => {
    const other = await anotherBrowser(browser);
    await openSecurity(page);
    await expect(sessionRows(page)).toHaveCount(2);

    const row = sessionRows(page).nth(1);
    await expect(row).toContainText('Dispositivo desconhecido');
    const dialog = await openEndSessionDialog(page, 'Dispositivo desconhecido');
    await dialog.getByRole('button', { name: 'Encerrar sessão' }).click();
    await expect(visibleText(page, ENDED)).toBeVisible();

    await other.goto('/account');
    await expect(other).toHaveURL(/\/login/);
    await other.context().close();
  });

  test('the user agent of the browser reaches the API', async ({ page }) => {
    await signIn(page);
    const userAgent = await page.evaluate(() => navigator.userAgent);

    const sessions = await readSessions();

    expect(sessions).toEqual([{ email: ANA, userAgent }]);
  });

  test('on a phone, the sessions are stacked and nothing overflows', async ({
    page,
  }) => {
    await openSecurity(page, CHROME_ON_WINDOWS);
    await page.setViewportSize({ width: 390, height: 844 });

    const row = sessionRow(page, 'Chrome no Windows');
    const label = row.getByText('Chrome no Windows', { exact: true });
    await expect(endButton(row)).toBeVisible();
    const [labelBox, buttonBox] = await Promise.all([
      label.boundingBox(),
      endButton(row).boundingBox(),
    ]);
    expect(buttonBox!.y).toBeGreaterThanOrEqual(labelBox!.y + labelBox!.height);
    await expect(sessionList(page).locator('table')).toHaveCount(0);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the widest rows fit, at 1440px and at 390px', async ({ page }) => {
    await openSecurity(
      page,
      { lastActiveAt: minutesAgo(59.2) },
      { browser: 'Safari', os: 'iPhone', lastActiveAt: minutesAgo(59.2) },
    );

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.reload();
      for (const label of ['Dispositivo desconhecido', 'Safari no iPhone']) {
        const row = sessionRow(page, label).filter({
          has: page.getByRole('button', { name: 'Encerrar', exact: true }),
        });
        await expect(row).toContainText('há 59 minutos');
        await endButton(row).scrollIntoViewIfNeeded();
        await expect(endButton(row)).toBeInViewport({ ratio: 1 });
        const cut = await row
          .locator('p')
          .evaluateAll((lines) =>
            lines.some((line) => line.scrollWidth > line.clientWidth),
          );
        expect(cut).toBe(false);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  });
});

for (const theme of ['light', 'dark'] as const) {
  test(`the tab Security has no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    test.slow();
    await storeTheme(page, theme);
    await openSecurity(page, {
      ...CHROME_ON_WINDOWS,
      lastActiveAt: minutesAgo(5),
    });
    expect(await violationsOf(page)).toEqual([]);

    await changePassword(page).click();
    await expect(fieldError(page, 'Senha atual')).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);

    const endSession = await openEndSessionDialog(page, 'Chrome no Windows');
    expect(await violationsOf(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(endSession).toBeHidden();

    await openEndOthersDialog(page);
    expect(await violationsOf(page)).toEqual([]);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-39 (005-conta-redesign): the area of the account without JavaScript', async ({
    page,
  }) => {
    await openOtherSession(ANA, CHROME_ON_WINDOWS);
    await signInWithoutJavaScript(page);

    await page.goto(SECURITY);

    // No axe here: it runs as a script in the page.
    await expect(currentPassword(page)).toBeVisible();
    await expect(newPassword(page)).toBeVisible();
    await expect(confirmation(page)).toBeVisible();
    await expect(changePassword(page)).toBeEnabled();
    await expect(sessionRows(page)).toHaveCount(2);
    await expect(sessionRows(page).first()).toContainText('Esta sessão');
    await expect(sessionRow(page, 'Chrome no Windows')).toBeVisible();
    await expect(visibleText(page, NO_SCRIPT)).toBeVisible();
  });

  test('changes the password', async ({ page }) => {
    await signInWithoutJavaScript(page);
    await page.goto(SECURITY);

    await fillPasswordForm(page);

    await expect(page).toHaveURL(`${SECURITY}?notice=password-changed`);
    await expect(visibleText(page, CHANGED)).toBeVisible();
  });
});
