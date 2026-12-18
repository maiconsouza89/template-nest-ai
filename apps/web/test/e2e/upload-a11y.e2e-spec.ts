import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  ANA,
  imageUrl,
  jpegOf,
  main,
  nameAccount,
  pngOf,
  resetAuth,
  setApiState,
  setLogo,
  setPhoto,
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

const blockButton = (page: Page, name: string) =>
  main(page)
    .locator('[data-slot="image-upload"]')
    .filter({ visible: true })
    .getByRole('button', { name, exact: true });

/** The pages of the blocks, with the button that opens the crop and its dialog. */
const PAGES = [
  {
    path: '/account',
    change: 'Trocar foto',
    dialog: 'Recortar a foto',
    file: (page: Page) => jpegOf(page, 800, 600),
  },
  {
    path: `/organizations/${FAKE_ORGANIZATION.id}`,
    change: 'Trocar logo',
    dialog: 'Recortar o logo',
    file: (page: Page) => pngOf(page, 800, 200),
  },
] as const;

test('CA-47: the tabs Profile and General, and the two dialogs of the crop, have no violation', async ({
  page,
}) => {
  test.setTimeout(180_000);
  // Ana with a photo, the owner of Acme with a logo.
  await nameAccount(ANA, 'Ana Souza');
  await setPhoto(ANA, imageUrl('ana'));
  await setLogo('Acme', imageUrl('acme'));
  await signIn(page);
  let runs = 0;

  for (const theme of ['light', 'dark'] as const) {
    await storeTheme(page, theme);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const { path, change, dialog, file } of PAGES) {
        await page.goto(path);
        await expect(blockButton(page, change)).toBeVisible();
        expect(await violationsOf(page), `${path}, ${width}, ${theme}`).toEqual(
          [],
        );
        runs++;

        const chooser = page.waitForEvent('filechooser');
        await blockButton(page, change).click();
        await (await chooser).setFiles(await file(page));
        const crop = page.getByRole('dialog', { name: dialog });
        await expect(crop).toBeVisible();
        await expect(
          crop.getByRole('button', { name: 'Salvar', exact: true }),
        ).toBeEnabled();
        expect(
          await violationsOf(page),
          `${dialog}, ${width}, ${theme}`,
        ).toEqual([]);
        runs++;
      }
    }
  }

  expect(runs).toBe(16);
});
