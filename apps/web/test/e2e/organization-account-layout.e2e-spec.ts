import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  avatarButton,
  BIA,
  boxOf,
  chooseImageFrom,
  field,
  imageLine,
  imageUrl,
  main,
  nameAccount,
  openAvatarMenu,
  openOtherSession,
  resetAuth,
  setApiState,
  setLogo,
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

const ACME = FAKE_ORGANIZATION.id;
const GENERAL = `/organizations/${ACME}`;
const MEMBERS = `/organizations/${ACME}/members`;
const DANGER = `/organizations/${ACME}/danger`;
const NO_JAVASCRIPT =
  'Para enviar uma imagem, ligue o JavaScript do navegador.';
const REFUSED = 'Use uma imagem JPEG, PNG ou WebP de até 10 MB.';
const GIF = {
  name: 'foto.gif',
  mimeType: 'image/gif',
  buffer: Buffer.from('GIF89a'),
};

// A `<header>` in `main` is not a landmark: found by its tag.
const areaHeader = (page: Page) => main(page).locator('header').first();
const headerAvatar = (page: Page) =>
  areaHeader(page).locator('[data-slot="avatar"]');
const region = (page: Page, name: string) =>
  main(page).getByRole('region', { name, exact: true });
const footerOf = (card: Locator) =>
  card.locator('[data-slot="settings-card-footer"]');

/** The color `value` gives, as the browser computes it, from a probe. */
const colorOf = (page: Page, value: string) =>
  page.evaluate((color) => {
    const probe = document.createElement('span');
    probe.style.color = color;
    document.body.append(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();
    return computed;
  }, value);

/** A style of `locator`, as the browser computes it. */
const styleOf = (locator: Locator, property: string) =>
  locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  );

/**
 * Expects the button over the avatar: its box inside the one of the avatar
 * grown by 8px, its center in the bottom right quarter of the avatar.
 */
async function expectOverTheCorner(page: Page, button: Locator) {
  const avatar = await boxOf(headerAvatar(page));
  const box = await boxOf(button);
  expect(box.x).toBeGreaterThanOrEqual(avatar.x - 8);
  expect(box.y).toBeGreaterThanOrEqual(avatar.y - 8);
  expect(box.x + box.width).toBeLessThanOrEqual(avatar.x + avatar.width + 8);
  expect(box.y + box.height).toBeLessThanOrEqual(avatar.y + avatar.height + 8);
  expect(box.x + box.width / 2).toBeGreaterThan(avatar.x + avatar.width / 2);
  expect(box.y + box.height / 2).toBeGreaterThan(avatar.y + avatar.height / 2);
}

test('CA-09: the tab in sight is underlined in the primary color, the others with no fill nor line', async ({
  page,
}) => {
  await signIn(page);
  await page.goto(MEMBERS);

  const tabs = main(page).getByRole('navigation', {
    name: 'Seções da organização',
  });
  const members = tabs.getByRole('link', { name: 'Membros', exact: true });
  await expect(members).toHaveAttribute('aria-current', 'page');
  expect(await styleOf(members, 'border-bottom-width')).toBe('2px');
  expect(await styleOf(members, 'border-bottom-color')).toBe(
    await colorOf(page, 'var(--primary)'),
  );

  const others = tabs.getByRole('link').filter({ hasNotText: 'Membros' });
  expect(await others.count()).toBeGreaterThan(0);
  for (const other of await others.all()) {
    await expect(other).not.toHaveAttribute('aria-current');
    expect(await styleOf(other, 'background-color')).toBe('rgba(0, 0, 0, 0)');
    const width = await styleOf(other, 'border-bottom-width');
    const color = await styleOf(other, 'border-bottom-color');
    expect(width === '0px' || color === 'rgba(0, 0, 0, 0)').toBe(true);
  }
});

test('CA-14: the row of the account shows its name and, by it, the badge "Você"', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await signIn(page);
  await page.goto(MEMBERS);

  const rows = main(page).getByRole('table').locator('tbody tr');
  const ana = rows.filter({ hasText: ANA });
  const cell = ana.locator('td').first();
  await expect(cell).toContainText('Ana Souza');
  const badge = cell.locator('[data-slot="badge"]');
  await expect(badge).toHaveText('Você');
  const name = await boxOf(cell.locator('[data-slot="person-name"]'));
  expect((await boxOf(badge)).x).toBeGreaterThan(name.x + name.width);
  await expect(rows.filter({ hasText: '(você)' })).toHaveCount(0);
  await expect(
    rows.filter({ hasText: BIA }).locator('[data-slot="badge"]', {
      hasText: 'Você',
    }),
  ).toHaveCount(0);
});

test('CA-18: the tab Security has the card "Senha" and the card "Sessões ativas", each button in the footer', async ({
  page,
}) => {
  await openOtherSession(ANA, { browser: 'Firefox', os: 'Windows' });
  await signIn(page);
  await page.goto('/account/security');

  const password = region(page, 'Senha');
  await expect(
    footerOf(password).getByRole('button', { name: 'Alterar senha' }),
  ).toBeVisible();
  const sessions = region(page, 'Sessões ativas');
  await expect(
    footerOf(sessions).getByRole('button', { name: 'Encerrar as outras' }),
  ).toBeVisible();
  await expect(
    main(page).getByRole('list', { name: 'Sessões ativas' }),
  ).toBeVisible();
});

test('only this session: the card "Sessões ativas" has no footer', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account/security');

  const sessions = region(page, 'Sessões ativas');
  await expect(sessions).toContainText('Esta sessão');
  await expect(footerOf(sessions)).toHaveCount(0);
});

test('CA-19: the tab General has the card "Nome", with the button in the footer, no card "Logo", and "Enviar logo" over the corner of the avatar', async ({
  page,
}) => {
  await setLogo('Acme', null);
  await signIn(page);
  await page.goto(GENERAL);

  const name = region(page, 'Nome');
  await expect(
    footerOf(name).getByRole('button', { name: 'Salvar' }),
  ).toBeVisible();
  await expect(region(page, 'Logo')).toHaveCount(0);
  await expect(main(page).getByRole('heading', { name: 'Logo' })).toHaveCount(
    0,
  );
  const send = avatarButton(page, 'Enviar logo');
  await expect(send).toBeVisible();
  await expectOverTheCorner(page, send);
});

test('CA-20: the actions of the Danger zone are rows of one box with the destructive border, each button on the right', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await signIn(page);
  await page.goto(DANGER);

  const zones = main(page).locator('[data-slot="danger-zone"]');
  await expect(zones).toHaveCount(1);
  const zone = zones.first();
  expect(await styleOf(zone, 'border-top-color')).toBe(
    await colorOf(page, 'var(--destructive)'),
  );
  const box = await boxOf(zone);
  for (const title of [
    'Sair da organização',
    'Transferir a propriedade',
    'Excluir a organização',
  ]) {
    const row = zone.getByRole('region', { name: title, exact: true });
    await expect(row).toBeVisible();
    const rowBox = await boxOf(row);
    const heading = await boxOf(row.getByRole('heading', { name: title }));
    const button = await boxOf(row.getByRole('button', { name: title }));
    expect(button.x).toBeGreaterThan(heading.x + heading.width);
    // The padding of the row, 24px, and the border of the box, 1px.
    expect(box.x + box.width - (button.x + button.width)).toBeLessThanOrEqual(
      25,
    );
    expect(button.y).toBeGreaterThanOrEqual(rowBox.y);
    expect(button.y + button.height).toBeLessThanOrEqual(
      rowBox.y + rowBox.height,
    );
  }
});

test('CA-73: "Enviar foto" over the corner of the avatar of the header opens the choice of a file', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account');

  const send = avatarButton(page, 'Enviar foto');
  await expect(send).toBeVisible();
  await expectOverTheCorner(page, send);
  await expect(region(page, 'Foto')).toHaveCount(0);
  await expect(main(page).getByRole('heading', { name: 'Foto' })).toHaveCount(
    0,
  );

  const chooser = page.waitForEvent('filechooser');
  await send.click();
  expect((await chooser).isMultiple()).toBe(false);
});

test('CA-74: "Alterar foto" opens the menu: "Remover" takes the photo out, "Trocar foto" chooses another', async ({
  page,
}) => {
  await setPhoto(ANA, imageUrl('ana'));
  await signIn(page);
  await page.goto('/account');
  await expect(headerAvatar(page).locator('img')).toBeVisible();

  const menu = await openAvatarMenu(page, 'Alterar foto');
  await expect(menu.getByRole('menuitem')).toHaveText([
    'Trocar foto',
    'Remover',
  ]);

  await menu.getByRole('menuitem', { name: 'Remover' }).click();

  await expect(avatarButton(page, 'Enviar foto')).toBeVisible();
  await expect(headerAvatar(page)).toHaveText('AS');
  await expect(headerAvatar(page).locator('img')).toHaveCount(0);

  await setPhoto(ANA, imageUrl('ana'));
  await page.reload();
  const chooser = page.waitForEvent('filechooser');
  await openAvatarMenu(page, 'Alterar foto');
  await menu.getByRole('menuitem', { name: 'Trocar foto' }).click();
  await chooser;
});

test('a GIF is refused in the line under the name, in the destructive color, and no dialog opens', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/account');

  await chooseImageFrom(page, 'Enviar foto', GIF);

  await expect(imageLine(page)).toHaveText(REFUSED);
  expect(await styleOf(imageLine(page), 'color')).toBe(
    await colorOf(page, 'var(--destructive)'),
  );
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('an account without its email verified sees the notice in the line, and no button', async ({
  page,
}) => {
  await nameAccount(BIA, 'Bia Lima');
  await unverifyEmail(BIA);
  await signIn(page, BIA);
  await page.goto('/account');

  await expect(imageLine(page)).toHaveText(
    'Verifique o seu email para enviar uma foto',
  );
  await expect(headerAvatar(page)).toHaveText('BL');
  await expect(areaHeader(page).getByRole('button')).toHaveCount(0);
});

test('a member sees the logo with no button, and the name as text in the card, with no footer', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await signIn(page, BIA);
  await page.goto(GENERAL);

  const name = region(page, 'Nome');
  await expect(name).toContainText('Acme');
  await expect(footerOf(name)).toHaveCount(0);
  await expect(headerAvatar(page)).toBeVisible();
  await expect(areaHeader(page).getByRole('button')).toHaveCount(0);
});

test('the headers of the other tabs have the avatar of 64px, with no button', async ({
  page,
}) => {
  await signIn(page);

  for (const path of [
    '/account/security',
    '/account/danger',
    MEMBERS,
    DANGER,
  ]) {
    await page.goto(path);

    const avatar = await boxOf(headerAvatar(page));
    expect(Math.round(avatar.width), path).toBe(64);
    expect(Math.round(avatar.height), path).toBe(64);
    await expect(areaHeader(page).getByRole('button')).toHaveCount(0);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the tab Profile has no button, the line asks for JavaScript, and the card Nome saves the name', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);

    // Inside a <noscript>: read as text only by what the page shows.
    await expect(
      imageLine(page).getByText(NO_JAVASCRIPT, { exact: true }),
    ).toBeVisible();
    await expect(areaHeader(page).getByRole('button')).toHaveCount(0);

    await field(page, 'Nome').fill('Ana Lima');
    await region(page, 'Nome').getByRole('button', { name: 'Salvar' }).click();

    await expect(page).toHaveURL('/account?notice=profile-saved');
    await expect(visibleText(page, 'Perfil salvo')).toBeVisible();
  });

  test('the tab General has no button, and the line asks for JavaScript', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);
    await page.goto(GENERAL);

    // Inside a <noscript>: read as text only by what the page shows.
    await expect(
      imageLine(page).getByText(NO_JAVASCRIPT, { exact: true }),
    ).toBeVisible();
    await expect(areaHeader(page).getByRole('button')).toHaveCount(0);
  });
});

for (const theme of ['light', 'dark'] as const) {
  test(`the tabs of the account and of the organization have no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    test.slow();
    await addMember(ACME, BIA, 'member');
    await openOtherSession(ANA, { browser: 'Firefox', os: 'Windows' });
    await setPhoto(ANA, imageUrl('ana'));
    await storeTheme(page, theme);
    await signIn(page);

    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      // The other tabs are read by `upload-a11y.e2e-spec.ts` and by
      // `organization-a11y.e2e-spec.ts`.
      for (const path of ['/account/security', '/account/danger', MEMBERS]) {
        await page.goto(path);
        await expect(headerAvatar(page)).toBeVisible();
        expect(await violationsOf(page), path).toEqual([]);
      }

      await page.goto('/account');
      await openAvatarMenu(page, 'Alterar foto');
      expect(await violationsOf(page)).toEqual([]);
    }
  });
}
