import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  BIA,
  invite,
  main,
  openDangerDialog,
  openInviteDialog,
  openMemberDialog,
  openSelect,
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
const AREA = `/organizations/${ACME}`;
// The widest email of a cell: cut with an ellipsis.
const LONG_EMAIL =
  'roberta.vasconcelos.nogueira@consultoria-exemplo-internacional.com.br';

const heading = (page: Page) => main(page).getByRole('heading', { level: 1 });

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

for (const theme of ['light', 'dark'] as const) {
  test(`CA-35: the area of the organization has no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    test.slow();
    await storeTheme(page, theme);
    // Acme with ana its owner, bia a member, two more members and two
    // invitations, one of them with a long email.
    await addMember(ACME, BIA, 'member');
    await addMember(ACME, 'caio@example.com', 'admin');
    await addMember(ACME, 'duda@example.com', 'member');
    await invite('eva@example.com');
    await invite(LONG_EMAIL, { role: 'admin' });
    await signIn(page);

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });

      await expectNoViolationIn(
        page,
        '/organizations',
        main(page).getByRole('heading', { name: 'Organizações' }),
      );
      await expectNoViolationIn(page, AREA, heading(page));
      await expectNoViolationIn(
        page,
        `${AREA}/invitations`,
        main(page).getByText('eva@example.com').filter({ visible: true }),
      );
      await expectNoViolationIn(
        page,
        `${AREA}/danger`,
        main(page).getByRole('region', { name: 'Excluir a organização' }),
      );
      await expectNoViolationIn(
        page,
        `${AREA}/members`,
        main(page).getByText(BIA).filter({ visible: true }),
      );

      // The dialogs of the tab Members.
      const inviteDialog = await openInviteDialog(page);
      expect(await violationsOf(page)).toEqual([]);
      if (width === 390) {
        await openSelect(page, 'Papel');
        expect(await violationsOf(page)).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.getByRole('listbox')).toBeHidden();
      }
      await close(page, inviteDialog);

      const changeRole = await openMemberDialog(
        page,
        BIA,
        'Mudar papel',
        `Mudar papel de ${BIA}`,
      );
      expect(await violationsOf(page)).toEqual([]);
      await close(page, changeRole);

      // The dialogs of the tab Danger zone.
      await page.goto(`${AREA}/danger`);
      for (const [title, name] of [
        ['Transferir a propriedade', 'Transferir a propriedade da Acme'],
        ['Excluir a organização', 'Excluir a Acme?'],
      ]) {
        const dialog = await openDangerDialog(page, title, name);
        expect(await violationsOf(page)).toEqual([]);
        await close(page, dialog);
      }
    }
  });
}
