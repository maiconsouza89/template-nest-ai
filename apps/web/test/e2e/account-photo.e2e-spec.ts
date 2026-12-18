import { expect, type Page, test } from '@playwright/test';
import {
  accountMenu,
  ANA,
  BIA,
  field,
  imageUrl,
  jpegOf,
  lastUpload,
  main,
  nameAccount,
  resetAuth,
  setApiState,
  setNextUpload,
  setPhoto,
  signIn,
  signInWithoutJavaScript,
  storeTheme,
  unverifyEmail,
  violationsOf,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
  await nameAccount(ANA, 'Ana Souza');
});

test.afterAll(() => setApiState('ok'));

const NOTE = 'JPEG, PNG ou WebP, até 10 MB.';
const REFUSED = 'Use uma imagem JPEG, PNG ou WebP de até 10 MB.';

const block = (page: Page) =>
  main(page).locator('[data-slot="image-upload"]').filter({ visible: true });
const blockButton = (page: Page, name: string) =>
  block(page).getByRole('button', { name, exact: true });
const blockAvatar = (page: Page) => block(page).locator('[data-slot="avatar"]');
const cropDialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Recortar a foto' });
const dialogButton = (page: Page, name: string) =>
  cropDialog(page).getByRole('button', { name, exact: true });

/** Chooses `file` from the button `name` of the block. */
async function chooseFile(
  page: Page,
  name: string,
  file: { name: string; mimeType: string; buffer: Buffer },
) {
  const chooser = page.waitForEvent('filechooser');
  await blockButton(page, name).click();
  await (await chooser).setFiles(file);
}

/** Ana, on `/account`, with the dialog of the crop of a JPEG open. */
async function openCrop(page: Page, width = 800, height = 600) {
  await signIn(page);
  await page.goto('/account');
  await chooseFile(page, 'Enviar foto', await jpegOf(page, width, height));
  await expectCropReady(page);
}

/** Expects the dialog of the crop open, Salvar enabled once the image loaded. */
async function expectCropReady(page: Page) {
  await expect(cropDialog(page)).toBeVisible();
  await expect(dialogButton(page, 'Salvar')).toBeEnabled();
}

/** Expects the avatar of the block with initials, and no image. */
async function expectInitials(page: Page, initials: string) {
  await expect(blockAvatar(page)).toHaveText(initials);
  await expect(blockAvatar(page).locator('img')).toHaveCount(0);
}

test('CA-30: sends the photo, and the avatars of the block and of the account menu show it', async ({
  page,
}) => {
  await openCrop(page);

  await dialogButton(page, 'Salvar').click();

  await expect(cropDialog(page)).toBeHidden();
  await expect(visibleText(page, 'Foto salva')).toBeVisible();
  await expect(page).toHaveURL('/account?notice=photo-saved');
  const photo = blockAvatar(page).locator('img');
  await expect(photo).toHaveAttribute('src', /\/__images\/.+\.webp$/);
  const src = await photo.getAttribute('src');
  await expect(
    accountMenu(page).locator('[data-slot="avatar"] img'),
  ).toHaveAttribute('src', src!);
  await expect(blockButton(page, 'Trocar foto')).toBeVisible();
});

test('CA-31: Salvar shows "Salvando…", disabled, until the answer', async ({
  page,
}) => {
  await openCrop(page);
  await setNextUpload({ delayMs: 2000 });

  await dialogButton(page, 'Salvar').click();

  // With the spinner, "Carregando", in its name.
  const saving = cropDialog(page).getByRole('button', { name: 'Salvando…' });
  await expect(saving).toBeVisible();
  await expect(saving).toBeDisabled();
  await expect(dialogButton(page, 'Cancelar')).toBeDisabled();
  await expect(cropDialog(page)).toBeHidden();
  await expect(visibleText(page, 'Foto salva')).toBeVisible();
});

test('CA-32: with a photo, the block has "Trocar foto" and "Remover", and the note', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account');
  // Without a photo: the other way around.
  await expect(blockButton(page, 'Enviar foto')).toBeVisible();
  await expect(blockButton(page, 'Remover')).toHaveCount(0);

  await setPhoto(ANA, imageUrl('ana'));
  await page.reload();

  await expect(blockButton(page, 'Trocar foto')).toBeVisible();
  await expect(blockButton(page, 'Remover')).toBeVisible();
  await expect(block(page).getByText(NOTE, { exact: true })).toBeVisible();
  await expect(blockButton(page, 'Enviar foto')).toHaveCount(0);
});

test('CA-33: removes the photo, with no confirmation', async ({ page }) => {
  await setPhoto(ANA, imageUrl('ana'));
  await signIn(page);
  await page.goto('/account');
  await expect(blockAvatar(page).locator('img')).toBeVisible();

  await blockButton(page, 'Remover').click();

  await expect(visibleText(page, 'Foto removida')).toBeVisible();
  await expect(page).toHaveURL('/account?notice=photo-removed');
  await expectInitials(page, 'AS');
  await expect(blockButton(page, 'Remover')).toHaveCount(0);
  await expect(blockButton(page, 'Enviar foto')).toBeVisible();
});

test('CA-34: a GIF, or a JPEG of 11 MB, is refused in the block, and no dialog opens', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account');
  await expect(block(page).getByText(NOTE, { exact: true })).toBeVisible();

  await chooseFile(page, 'Enviar foto', {
    name: 'foto.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('GIF89a'),
  });

  await expect(block(page).getByText(REFUSED, { exact: true })).toBeVisible();
  await expect(cropDialog(page)).toHaveCount(0);

  await page.reload();
  await chooseFile(page, 'Enviar foto', {
    name: 'foto.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.alloc(11 * 1024 * 1024),
  });

  await expect(block(page).getByText(REFUSED, { exact: true })).toBeVisible();
  await expect(cropDialog(page)).toHaveCount(0);
});

for (const [id, status, message] of [
  ['CA-35', 422, 'Use uma imagem JPEG, PNG ou WebP.'],
  [
    'CA-36',
    503,
    'Não foi possível salvar a imagem agora. Tente de novo em instantes.',
  ],
] as const) {
  test(`${id}: the ${status} of the API stays in the dialog`, async ({
    page,
  }) => {
    await openCrop(page);
    await setNextUpload({ status });

    await dialogButton(page, 'Salvar').click();

    await expect(cropDialog(page).getByRole('alert')).toContainText(
      'Não foi possível salvar a foto',
    );
    await expect(cropDialog(page).getByRole('alert')).toContainText(message);
    await expect(cropDialog(page)).toBeVisible();
    await expect(dialogButton(page, 'Salvar')).toBeEnabled();
    await expectInitials(page, 'AS');
  });
}

test('CA-37: an account without its email verified sees the notice, and no button', async ({
  page,
}) => {
  await nameAccount(BIA, 'Bia Lima');
  await unverifyEmail(BIA);
  await signIn(page, BIA);
  await page.goto('/account');

  await expectInitials(page, 'BL');
  await expect(
    block(page).getByText('Verifique o seu email para enviar uma foto', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(blockButton(page, 'Enviar foto')).toHaveCount(0);
  await expect(block(page).getByRole('button')).toHaveCount(0);
});

test('CA-38: the crop of a wide photo, at the smallest zoom, covers the round frame', async ({
  page,
}) => {
  await openCrop(page, 1600, 900);
  const frame = cropDialog(page).locator('[data-testid="cropper"]');
  await expect(frame).toBeVisible();
  expect(
    await frame.evaluate((element) => getComputedStyle(element).borderRadius),
  ).toBe('50%');

  const zoom = cropDialog(page).getByRole('slider', { name: 'Zoom' });
  await zoom.focus();
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  await expect(zoom).toHaveAttribute('aria-valuenow', '1');
  await dialogButton(page, 'Salvar').click();
  await expect(visibleText(page, 'Foto salva')).toBeVisible();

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
      let transparent = 0;
      for (let alpha = 3; alpha < pixels.length; alpha += 4) {
        if (pixels[alpha] < 255) transparent++;
      }
      const alphaAt = (x: number, y: number) =>
        pixels[(y * bitmap.width + x) * 4 + 3];
      const last = bitmap.width - 1;
      return {
        width: bitmap.width,
        height: bitmap.height,
        transparent,
        corners: [
          alphaAt(0, 0),
          alphaAt(last, 0),
          alphaAt(0, last),
          alphaAt(last, last),
        ],
      };
    },
    [base64, type] as const,
  );
  expect(sent.width).toBe(sent.height);
  expect(sent.corners).toEqual([255, 255, 255, 255]);
  expect(sent.transparent).toBe(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-43: the block asks for JavaScript, and the form of the name saves it', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);

    await expectInitials(page, 'AS');
    await expect(
      block(page).getByText(
        'Para enviar uma imagem, ligue o JavaScript do navegador.',
        { exact: true },
      ),
    ).toBeVisible();
    await expect(
      main(page).getByRole('button', { name: 'Enviar foto' }),
    ).toHaveCount(0);

    await field(page, 'Nome').fill('Ana Lima');
    await main(page).getByRole('button', { name: 'Salvar' }).click();

    await expect(page).toHaveURL('/account?notice=profile-saved');
    await expect(visibleText(page, 'Perfil salvo')).toBeVisible();
    await expectInitials(page, 'AL');
  });
});

for (const theme of ['light', 'dark'] as const) {
  test(`the block and the dialog of the crop have no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    test.slow();
    await storeTheme(page, theme);
    await signIn(page);

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/account');
      await expect(blockButton(page, 'Enviar foto')).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);

      await chooseFile(page, 'Enviar foto', await jpegOf(page, 800, 600));
      await expectCropReady(page);
      expect(await violationsOf(page)).toEqual([]);

      await setNextUpload({ status: 503 });
      await dialogButton(page, 'Salvar').click();
      await expect(cropDialog(page).getByRole('alert')).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);
    }
  });
}
