import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  activeOrganization,
  addMember,
  ANA,
  avatarButton,
  BIA,
  chooseImageFrom,
  imageUrl,
  lastUpload,
  main,
  openAvatarMenu,
  pngOf,
  resetAuth,
  setApiState,
  setLogo,
  signIn,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const GENERAL = `/organizations/${ACME}`;
const NOTE = 'JPEG, PNG ou WebP, até 10 MB.';

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const block = (page: Page) =>
  main(page).locator('[data-slot="image-upload"]').filter({ visible: true });
const blockAvatar = (page: Page) => block(page).locator('[data-slot="avatar"]');
const areaHeader = (page: Page) => main(page).locator('header');
const cropDialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Recortar o logo' });
const dialogButton = (page: Page, name: string) =>
  cropDialog(page).getByRole('button', { name, exact: true });

/** Expects the avatar in `place` with the image of `src`, loaded. */
async function expectImage(place: Locator, src: string | RegExp) {
  const image = place.locator('[data-slot="avatar"] img');
  await expect(image).toHaveAttribute('src', src);
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
}

/** Ana, on the tab General of Acme, with the dialog of the crop of a PNG open. */
async function openCrop(page: Page, width: number, height: number) {
  await signIn(page, ANA);
  await page.goto(GENERAL);
  await chooseImageFrom(page, 'Enviar logo', await pngOf(page, width, height));
  await expect(cropDialog(page)).toBeVisible();
  await expect(dialogButton(page, 'Salvar')).toBeEnabled();
}

test('CA-39: the crop of a wide logo shows it whole in the square frame, and sends it with transparent bands', async ({
  page,
}) => {
  await openCrop(page, 800, 200);

  const frame = cropDialog(page).locator('[data-testid="cropper"]');
  await expect(frame).toBeVisible();
  expect(
    await frame.evaluate((element) => getComputedStyle(element).borderRadius),
  ).not.toBe('50%');
  const frameBox = (await frame.boundingBox())!;
  expect(Math.abs(frameBox.width - frameBox.height)).toBeLessThanOrEqual(1);
  const logoBox = (await cropDialog(page).locator('img').boundingBox())!;
  expect(logoBox.x).toBeGreaterThanOrEqual(frameBox.x - 1);
  expect(logoBox.y).toBeGreaterThanOrEqual(frameBox.y - 1);
  expect(logoBox.x + logoBox.width).toBeLessThanOrEqual(
    frameBox.x + frameBox.width + 1,
  );
  expect(logoBox.y + logoBox.height).toBeLessThanOrEqual(
    frameBox.y + frameBox.height + 1,
  );
  // Wide to the sides of the frame, and not cut.
  expect(logoBox.width).toBeGreaterThan(frameBox.width - 2);

  await dialogButton(page, 'Salvar').click();
  await expect(visibleText(page, 'Logo salvo')).toBeVisible();

  const { base64, type } = await lastUpload();
  expect(['image/webp', 'image/png']).toContain(type);
  const sent = await page.evaluate(
    async ([data, mime]) => {
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: mime }));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const { data: pixels } = context.getImageData(
        0,
        0,
        bitmap.width,
        bitmap.height,
      );
      const alphaRow = (y: number) =>
        Array.from(
          { length: bitmap.width },
          (_, x) => pixels[(y * bitmap.width + x) * 4 + 3],
        );
      return {
        width: bitmap.width,
        height: bitmap.height,
        top: alphaRow(0),
        middle: alphaRow(Math.floor(bitmap.height / 2)),
        bottom: alphaRow(bitmap.height - 1),
      };
    },
    [base64, type] as const,
  );
  expect(sent.width).toBe(sent.height);
  expect(new Set(sent.top)).toEqual(new Set([0]));
  expect(new Set(sent.bottom)).toEqual(new Set([0]));
  expect(new Set(sent.middle)).toEqual(new Set([255]));
});

test('CA-40: sends the logo, and the avatars of the header of the area and of the switcher show it', async ({
  page,
}) => {
  await openCrop(page, 400, 400);

  await dialogButton(page, 'Salvar').click();

  await expect(cropDialog(page)).toBeHidden();
  await expect(visibleText(page, 'Logo salvo')).toBeVisible();
  await expect(page).toHaveURL(GENERAL);
  const logo = blockAvatar(page).locator('img');
  await expect(logo).toHaveAttribute('src', /\/__images\/.+\.webp$/);
  const src = (await logo.getAttribute('src'))!;
  await expectImage(areaHeader(page), src);
  await expectImage(activeOrganization(page), src);
  await expect(avatarButton(page, 'Alterar logo')).toBeVisible();
});

test('CA-41: removes the logo, and the header of the area shows the initials of Acme', async ({
  page,
}) => {
  await setLogo('Acme', imageUrl('acme'));
  await signIn(page, ANA);
  await page.goto(GENERAL);
  await expectImage(areaHeader(page), imageUrl('acme'));

  const menu = await openAvatarMenu(page, 'Alterar logo');
  await menu.getByRole('menuitem', { name: 'Remover' }).click();

  await expect(visibleText(page, 'Logo removido')).toBeVisible();
  await expect(page).toHaveURL(GENERAL);
  const headerAvatar = areaHeader(page).locator('[data-slot="avatar"]');
  await expect(headerAvatar).toHaveText('AC');
  await expect(headerAvatar.locator('img')).toHaveCount(0);
  await expect(avatarButton(page, 'Enviar logo')).toBeVisible();
});

test('CA-42: a member sees the logo, without "Alterar logo", its menu nor the note', async ({
  page,
  browser,
}) => {
  await setLogo('Acme', imageUrl('acme'));
  // bia plays duda: a member of Acme, of which ana is the owner.
  await addMember(ACME, BIA, 'member');
  // Ana, the owner, sees the button, described by the note, and its menu.
  await signIn(page, ANA);
  await page.goto(GENERAL);
  await expect(avatarButton(page, 'Alterar logo')).toHaveAccessibleDescription(
    NOTE,
  );
  const menu = await openAvatarMenu(page, 'Alterar logo');
  await expect(menu.getByRole('menuitem')).toHaveText([
    'Trocar logo',
    'Remover',
  ]);

  // Duda, in a browser apart.
  const context = await browser.newContext();
  const duda = await context.newPage();
  await signIn(duda, BIA);
  await duda.goto(GENERAL);

  await expectImage(block(duda), imageUrl('acme'));
  await expect(
    main(duda).getByRole('button', { name: 'Alterar logo' }),
  ).toHaveCount(0);
  await expect(block(duda).getByRole('button')).toHaveCount(0);
  await expect(main(duda).getByText(NOTE, { exact: true })).toHaveCount(0);
  await context.close();
});
