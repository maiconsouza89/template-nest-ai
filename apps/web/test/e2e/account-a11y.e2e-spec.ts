import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  BIA,
  clickUntilVisible,
  EDU,
  field,
  invitationRegisterPath,
  invite,
  main,
  openDangerDialog,
  openOtherSession,
  resetAuth,
  setApiState,
  signIn,
  storeTheme,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const ACME = FAKE_ORGANIZATION.id;
const WIDTHS = [1440, 390];

/** Closes `dialog` by the keyboard. */
async function close(page: Page, dialog: Locator) {
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
}

/** Opens `path` and expects no violation once `ready` shows. */
async function expectNoViolationIn(page: Page, path: string, ready: Locator) {
  await page.goto(path);
  await expect(ready).toBeVisible();
  expect(await violationsOf(page)).toEqual([]);
}

/** Opens the alert dialog of `name` from `trigger`, and expects no violation. */
async function expectNoViolationInDialog(
  page: Page,
  trigger: Locator,
  name: string,
) {
  const dialog = page.getByRole('alertdialog', { name });
  await clickUntilVisible(trigger, dialog);
  expect(await violationsOf(page)).toEqual([]);
  await close(page, dialog);
}

for (const theme of ['light', 'dark'] as const) {
  test(`CA-40 (005-conta-redesign): the area of the account has no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    test.slow();
    await storeTheme(page, theme);
    // Ana signed in on another browser, owner of Acme with Bia, also owner.
    await openOtherSession(ANA, { browser: 'Chrome', os: 'Windows' });
    await addMember(ACME, BIA, 'owner');
    const invitation = invitationRegisterPath(await invite(EDU));

    // The sign-ups, without a session.
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoViolationIn(page, '/register', field(page, 'Nome'));
      await expectNoViolationIn(page, invitation, field(page, 'Nome'));
    }

    // The account of the sidebar shows only on a computer.
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });

      await expectNoViolationIn(page, '/account', field(page, 'Nome'));
      await expectNoViolationIn(
        page,
        '/account/security',
        main(page).getByRole('list', { name: 'Sessões ativas' }),
      );
      await expectNoViolationInDialog(
        page,
        main(page)
          .getByRole('button', { name: 'Encerrar', exact: true })
          .filter({ visible: true }),
        'Encerrar a sessão do Chrome no Windows?',
      );
      await expectNoViolationInDialog(
        page,
        main(page).getByRole('button', {
          name: 'Encerrar as outras',
          exact: true,
        }),
        'Encerrar as outras sessões?',
      );

      await expectNoViolationIn(
        page,
        '/account/danger',
        main(page).getByRole('region', { name: 'Excluir conta' }),
      );
      const dialog = await openDangerDialog(
        page,
        'Excluir conta',
        'Excluir a sua conta?',
      );
      expect(await violationsOf(page)).toEqual([]);
      await close(page, dialog);
    }
  });
}
