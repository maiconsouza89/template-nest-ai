import { expect, type Page, test } from '@playwright/test';
import {
  accountMenu,
  ANA,
  menuItem,
  openAccountMenu,
  openThemeMenu,
  resetAuth,
  setApiState,
  signIn,
  themeOption,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

// The `--background` of each theme, in globals.css, as the browser
// computes the background of the `<body>`: the build writes it in Lab.
const BACKGROUNDS = {
  light: 'lab(98.1329 1.01522 1.98586)',
  dark: 'lab(4.43674 0.456363 1.14599)',
};

// What one frame showed, recorded in the page for CA-16.
type Frame = { classes: string; background: string };
type Recorded = { themeFrames: Frame[] };

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const htmlClasses = (page: Page) =>
  page.evaluate(() => [...document.documentElement.classList]);

/** Chooses `name` of the submenu "Tema", and closes the menu. */
async function chooseTheme(page: Page, name: string) {
  await openThemeMenu(page);
  await themeOption(page, name).click();
  await expect(themeOption(page, name)).toBeChecked();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
}

/** Signs ana in on the computer and opens `/`, the home, in the shell. */
async function openHome(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  await page.goto('/');
}

test.describe('the theme', () => {
  test('CA-08 the account menu', async ({ page }) => {
    await openHome(page);

    await expect(accountMenu(page)).toHaveAccessibleName(
      `Menu da conta: Sem nome ${ANA}`,
    );
    await expect(accountMenu(page)).toContainText(ANA);
    await expect(accountMenu(page).locator('[data-slot="avatar"]')).toHaveText(
      'AN',
    );
    await openAccountMenu(page);

    await expect(page.getByRole('menu').getByRole('menuitem')).toHaveText([
      'Conta',
      'Tema',
      'Sair',
    ]);
    await expect(menuItem(page, 'Conta')).toHaveAttribute('href', '/account');
  });

  test('CA-15 chooses the dark theme', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openHome(page);
    await expect.poll(() => background(page)).toBe(BACKGROUNDS.light);
    // A new load would fire `load` again: there must be none.
    let loads = 0;
    page.on('load', () => loads++);
    const url = page.url();

    await openThemeMenu(page);
    await expect(themeOption(page, 'Sistema')).toBeChecked();
    await themeOption(page, 'Escuro').click();

    await expect(themeOption(page, 'Escuro')).toBeChecked();
    await expect(themeOption(page, 'Sistema')).not.toBeChecked();
    expect(await htmlClasses(page)).toContain('dark');
    await expect.poll(() => background(page)).toBe(BACKGROUNDS.dark);
    expect(page.url()).toBe(url);
    expect(loads).toBe(0);
  });

  test('CA-16 the theme is remembered without a flash', async ({
    page,
    context,
  }, testInfo) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openHome(page);
    await chooseTheme(page, 'Escuro');
    // A visit after: a new page of the same browser, without the session
    // (with it, /login sends to /account). The choice stays in localStorage.
    await context.clearCookies();
    const visit = await context.newPage();
    await visit.emulateMedia({ colorScheme: 'light' });
    // Every frame, before and after React hydrates: the callbacks of
    // requestAnimationFrame run before each paint.
    await visit.addInitScript(() => {
      const frames: Frame[] = [];
      (window as unknown as Recorded).themeFrames = frames;
      const record = () => {
        if (document.body) {
          frames.push({
            classes: document.documentElement.className,
            background: getComputedStyle(document.body).backgroundColor,
          });
        }
        if (frames.length < 120) requestAnimationFrame(record);
      };
      requestAnimationFrame(record);
    });
    const messages: string[] = [];
    visit.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        messages.push(message.text());
      }
    });
    visit.on('pageerror', (error) => messages.push(error.message));
    // A slow network, near the "Slow 3G" of Chrome, as in CA-12: the HTML
    // arrives in pieces, and the browser paints between them.
    const cdp = await context.newCDPSession(visit);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (400 * 1024) / 8,
      uploadThroughput: (400 * 1024) / 8,
    });

    await visit.goto('/login', { waitUntil: 'commit' });
    // The page measured is the login, and not a page it sends to.
    expect(new URL(visit.url()).pathname).toBe('/login');
    // The first paint, for the evidence.
    await visit.waitForFunction(() => document.body !== null);
    await testInfo.attach('CA-16 first paint of /login', {
      body: await visit.screenshot(),
      contentType: 'image/png',
    });
    for (let load = 0; load < 3; load++) {
      if (load > 0) await visit.reload();
      await visit.waitForLoadState('networkidle');
      await expect(
        visit.getByRole('heading', { name: 'Entrar' }),
      ).toBeVisible();
      const frames = await visit.evaluate(
        () => (window as unknown as Recorded).themeFrames,
      );
      expect(frames.length).toBeGreaterThan(0);
      // No frame shows the light theme.
      expect(
        frames.filter(
          ({ classes, background }) =>
            !classes.split(' ').includes('dark') ||
            background !== BACKGROUNDS.dark,
        ),
      ).toEqual([]);
    }
    expect(messages).toEqual([]);
  });

  test('CA-17 the system theme follows the operating system', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openHome(page);
    await expect.poll(() => background(page)).toBe(BACKGROUNDS.light);
    let loads = 0;
    page.on('load', () => loads++);

    await page.emulateMedia({ colorScheme: 'dark' });

    await expect.poll(() => background(page)).toBe(BACKGROUNDS.dark);
    expect(await htmlClasses(page)).not.toContain('dark');
    expect(loads).toBe(0);
  });

  test('a choice of Claro wins over the system, and Sistema forgets it', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await openHome(page);
    await expect.poll(() => background(page)).toBe(BACKGROUNDS.dark);

    await chooseTheme(page, 'Claro');
    await expect.poll(() => background(page)).toBe(BACKGROUNDS.light);
    await page.reload();
    await expect.poll(() => background(page)).toBe(BACKGROUNDS.light);

    await chooseTheme(page, 'Sistema');
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBeNull();
    await expect.poll(() => background(page)).toBe(BACKGROUNDS.dark);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false, colorScheme: 'dark' });

  test('the login follows the dark theme of the system', async ({ page }) => {
    await page.goto('/login');

    expect(await background(page)).toBe(BACKGROUNDS.dark);
  });
});
