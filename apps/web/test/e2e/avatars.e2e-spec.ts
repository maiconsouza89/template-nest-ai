import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  accountMenu,
  activeOrganization,
  addMember,
  ANA,
  BIA,
  goneImageUrl,
  imageUrl,
  main,
  nameAccount,
  resetAuth,
  setApiState,
  setLogo,
  setPhoto,
  signIn,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const MEMBERS = `/organizations/${FAKE_ORGANIZATION.id}/members`;

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
  // Ana Souza, the owner of Acme, and bia, a member, without a name.
  await nameAccount(ANA, 'Ana Souza');
  await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
});

const table = (page: Page) => main(page).getByRole('table');
/** The row of the member of `email`, in the table of the tab Members. */
const memberRow = (page: Page, email: string) =>
  table(page).locator('tbody tr').filter({ hasText: email });
/** The row of the organization of `name`, in the table of `/organizations`. */
const organizationRow = (page: Page, name: string) =>
  table(page)
    .locator('tbody tr')
    .filter({ has: page.getByRole('link', { name, exact: true }) });
const avatarOf = (row: Locator) => row.locator('[data-slot="avatar"]');
const imageOf = (row: Locator) => avatarOf(row).locator('img');

/** Expects the avatar of `row` with the image of `src`, loaded. */
async function expectImage(row: Locator, src: string) {
  const image = imageOf(row);
  await expect(image).toHaveAttribute('src', src);
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
}

/** Expects the avatar of `row` with `initials`, and no image. */
async function expectInitials(row: Locator, initials: string) {
  await expect(avatarOf(row)).toHaveText(initials);
  await expect(imageOf(row)).toHaveCount(0);
}

test('CA-44: the avatar of a photo that does not load shows the initials', async ({
  page,
}) => {
  await setPhoto(ANA, goneImageUrl('ana'));
  const failed = page.waitForResponse(goneImageUrl('ana'));
  await signIn(page, ANA);

  await page.goto(MEMBERS);

  expect((await failed).status()).toBe(404);
  await expectInitials(memberRow(page, ANA), 'AS');
});

test('CA-45: the members and the list show the photo, the initials and the logo', async ({
  page,
}) => {
  await signIn(page, ANA);

  // Before: no photo and no logo, only the initials.
  await page.goto(MEMBERS);
  await expectInitials(memberRow(page, ANA), 'AS');
  await expectInitials(memberRow(page, BIA), 'BI');
  await page.goto('/organizations');
  await expectInitials(organizationRow(page, 'Acme'), 'AC');

  await setPhoto(ANA, imageUrl('ana'));
  await setLogo('Acme', imageUrl('acme'));

  await page.goto(MEMBERS);
  await expectImage(memberRow(page, ANA), imageUrl('ana'));
  await expectInitials(memberRow(page, BIA), 'BI');
  await page.goto('/organizations');
  await expectImage(organizationRow(page, 'Acme'), imageUrl('acme'));
});

test('CA-46: the image of the avatar is decorative, and the name is read once', async ({
  page,
}) => {
  await setPhoto(ANA, imageUrl('ana'));
  await signIn(page, ANA);

  await page.goto(MEMBERS);
  const row = memberRow(page, ANA);
  await expectImage(row, imageUrl('ana'));

  await expect(imageOf(row)).toHaveAttribute('alt', '');
  await expect(avatarOf(row)).toHaveAttribute('aria-hidden', 'true');
  await expect(row.getByRole('img')).toHaveCount(0);
  const read = await row.getByRole('cell').first().ariaSnapshot();
  expect(read.split('Ana Souza')).toHaveLength(2);
  expect(read).not.toContain('AS');
  expect(await violationsOf(page)).toEqual([]);
});

test('the photo and the logo reach the sidebar and the headers of the account and of the organization', async ({
  page,
}) => {
  await setPhoto(ANA, imageUrl('ana'));
  await setLogo('Acme', imageUrl('acme'));
  await signIn(page, ANA);

  await page.goto(`/organizations/${FAKE_ORGANIZATION.id}`);
  await expectImage(accountMenu(page), imageUrl('ana'));
  await expectImage(activeOrganization(page), imageUrl('acme'));
  await expectImage(main(page).locator('header'), imageUrl('acme'));

  await page.goto('/account');
  await expectImage(main(page).locator('header'), imageUrl('ana'));
});
