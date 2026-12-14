import { expect, type Page, test } from '@playwright/test';
import {
  mainNav,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

// Signs in on the computer, where `signIn()` waits for the sidebar, and
// only then turns into a phone.
test.beforeEach(async ({ page }) => {
  await setApiState('ok');
  await resetAuth();
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  await page.setViewportSize({ width: 390, height: 844 });
});

const topBar = (page: Page) => page.getByRole('banner');
const openMenu = (page: Page) =>
  topBar(page).getByRole('button', { name: 'Abrir menu', exact: true });
const menuPanel = (page: Page) =>
  page.getByRole('dialog', { name: 'Menu lateral' });

test.describe('the shell on the phone', () => {
  test('CA-13 the bar of the phone', async ({ page }) => {
    await page.goto('/');

    await expect(openMenu(page)).toBeVisible();
    await expect(topBar(page)).toContainText('Acme');
    await expect(mainNav(page)).toBeHidden();
    await expect(sidebar(page).locator('[data-slot="sidebar"]')).toBeHidden();
  });

  test('CA-14 the panel of the menu on the phone', async ({ page }) => {
    await page.goto('/');

    // A tap before React takes the page over does nothing: tap again.
    await expect(async () => {
      await openMenu(page).click();
      await expect(menuPanel(page)).toBeVisible({ timeout: 1_000 });
    }).toPass();

    const nav = menuPanel(page).getByRole('navigation', {
      name: 'Navegação principal',
    });
    await expect(nav).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);

    await nav.getByRole('link', { name: 'Tarefas' }).click();

    await expect(page).toHaveURL('/tasks');
    await expect(menuPanel(page)).toHaveCount(0);
  });
});
