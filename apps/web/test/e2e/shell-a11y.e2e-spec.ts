import { expect, type Page, test } from '@playwright/test';
import {
  animationsEnd,
  clickUntilVisible,
  menuDrawer,
  menuItem,
  openThemeMenu,
  phoneMenuButton,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  signInOnThePhone,
  storeTheme,
  themeOption,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

const THEMES = [
  { theme: 'light', name: 'Claro' },
  { theme: 'dark', name: 'Escuro' },
] as const;

const sidebarState = (page: Page) =>
  sidebar(page).locator('[data-slot="sidebar"]');
// The toggle in sight: in the bar of the page on the computer, in the bar
// of the phone on it.
const toggle = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const expectTheme = (page: Page, theme: string) =>
  expect(page.locator('html')).toHaveClass(new RegExp(`\\b${theme}\\b`));

for (const { theme, name } of THEMES) {
  test.describe(`the shell in the theme ${name}`, () => {
    test(`CA-21 the shell has no violations in both themes: ${name}`, async ({
      page,
    }) => {
      await storeTheme(page, theme);
      await page.setViewportSize({ width: 1440, height: 900 });
      await signIn(page);
      await page.goto('/');
      await expect(
        page.getByRole('heading', { level: 1, name: 'Olá!' }),
      ).toBeVisible();
      await expectTheme(page, theme);

      // At 1440px, with the sidebar open.
      await expect(sidebarState(page)).toHaveAttribute(
        'data-state',
        'expanded',
      );
      expect(await violationsOf(page)).toEqual([]);

      // The account menu, with the submenu "Tema" open.
      await openThemeMenu(page);
      await expect(themeOption(page, name)).toBeChecked();
      expect(await violationsOf(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('menu')).toHaveCount(0);

      // At 1440px, collapsed.
      await toggle(page, 'Recolher menu').click();
      await expect(sidebarState(page)).toHaveAttribute(
        'data-state',
        'collapsed',
      );
      expect(await violationsOf(page)).toEqual([]);
      await toggle(page, 'Abrir menu').click();
      await expect(sidebarState(page)).toHaveAttribute(
        'data-state',
        'expanded',
      );

      // At 390px, with the panel of the menu open.
      await page.setViewportSize({ width: 390, height: 844 });
      await toggle(page, 'Abrir menu').click();
      const panel = page.getByRole('dialog', { name: 'Menu lateral' });
      await expect(panel).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);

      // On the phone, the submenu "Tema" opens whole inside the screen.
      await panel.getByRole('button', { name: /^Menu da conta/ }).click();
      await menuItem(page, 'Tema').click();
      const themes = page.getByRole('menuitemradio');
      await expect(themes).toHaveCount(3);
      for (const option of await themes.all()) {
        await expect(option).toBeInViewport({ ratio: 1 });
      }
      expect(await violationsOf(page)).toEqual([]);
    });

    test(`the login has no violations: ${name}`, async ({ page }) => {
      await storeTheme(page, theme);
      await page.goto('/login');
      await expectTheme(page, theme);

      expect(await violationsOf(page)).toEqual([]);
    });
  });
}

test.describe('what axe reads of the panel of the menu, on the phone', () => {
  test('CA-13 (008-performance-dos-testes): waits for a panel that has not begun to fade in', async ({
    page,
  }) => {
    await storeTheme(page, 'dark');
    await signInOnThePhone(page);
    // Base UI starts the transition of the panel in the frame after it shows.
    // Held here, as a busy machine does, up to the event `frames`.
    await page.evaluate(() => {
      const request = window.requestAnimationFrame.bind(window);
      const frames = new Promise((resolve) =>
        window.addEventListener('frames', resolve, { once: true }),
      );
      window.requestAnimationFrame = (callback) =>
        request(() => void frames.then(() => callback(performance.now())));
    });
    const panel = menuDrawer(page);
    const opacity = () =>
      panel.evaluate((element) => getComputedStyle(element).opacity);

    await clickUntilVisible(phoneMenuButton(page), panel);
    expect(await opacity()).toBe('0');
    const end = animationsEnd(page);
    await page.evaluate(() => window.dispatchEvent(new Event('frames')));
    await end;

    expect(await opacity()).toBe('1');
  });

  test('CA-14 (008-performance-dos-testes): a contrast that is low once the panel is still fails', async ({
    page,
  }) => {
    await storeTheme(page, 'dark');
    await signInOnThePhone(page);
    await page.addStyleTag({
      content: `/* injected by the test */
        [data-slot="avatar-fallback"] { color: #555 !important; }`,
    });

    await clickUntilVisible(phoneMenuButton(page), menuDrawer(page));
    const violations = await violationsOf(page);

    expect(violations.map(({ id }) => id)).toEqual(['color-contrast']);
    const texts = violations[0].nodes.map(({ html }) => html);
    expect(texts).toContainEqual(
      expect.stringMatching(/data-slot="avatar-fallback".*>AC</),
    );
  });
});
