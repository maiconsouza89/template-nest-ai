import { expect, type Page, test } from '@playwright/test';
import {
  main,
  mainNav,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => {
  await setApiState('ok');
  await resetAuth();
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
});

// The width of the sidebar in each state, with the 8px around it on the
// frame: collapsed, the strip of icons.
const WIDTHS = { collapsed: 66, expanded: 256 };
type State = keyof typeof WIDTHS;
// What one frame showed of the sidebar, recorded in the page for CA-12.
type Frame = { state: string | null; width: number };
type Recorded = { sidebarFrames: Frame[] };

// The sidebar itself, the element the shadcn component marks with its state.
const sidebarState = (page: Page) =>
  sidebar(page).locator('[data-slot="sidebar"]');

const sidebarWidth = async (page: Page) =>
  (await sidebar(page).locator('[data-slot="sidebar-container"]').boundingBox())
    ?.width;

// On the computer, the toggle is in the bar of the page, in the panel.
const toggle = (page: Page, name: string) =>
  main(page).getByRole('button', { name, exact: true });

async function expectState(page: Page, state: State) {
  await expect(sidebarState(page)).toHaveAttribute('data-state', state);
  await expect.poll(() => sidebarWidth(page)).toBe(WIDTHS[state]);
}

/**
 * Does `act` until the sidebar is in `state`: before React takes the page
 * over, a click or a key does nothing.
 */
async function until(page: Page, state: State, act: () => Promise<void>) {
  await expect(async () => {
    await act();
    await expect(sidebarState(page)).toHaveAttribute('data-state', state, {
      timeout: 1_000,
    });
  }).toPass();
}

test.describe('collapsing the sidebar', () => {
  test('CA-10 collapses the sidebar by the button', async ({ page }) => {
    await page.goto('/');
    await expectState(page, 'expanded');

    await until(page, 'collapsed', () => toggle(page, 'Recolher menu').click());

    await expectState(page, 'collapsed');
    await expect(toggle(page, 'Abrir menu')).toBeVisible();
    // The panel follows the strip, 8px from it.
    await expect
      .poll(async () => {
        const strip = await sidebar(page)
          .locator('[data-slot="sidebar-inner"]')
          .boundingBox();
        const panel = await main(page).boundingBox();
        return strip && panel && panel.x - (strip.x + strip.width);
      })
      .toBe(8);
    // Each link only shows its icon: the box of the button, 32px.
    for (const link of await mainNav(page).getByRole('link').all()) {
      await expect.poll(async () => (await link.boundingBox())?.width).toBe(32);
    }
    // Focused by the keyboard, "Tarefas" shows its name in a tooltip.
    await mainNav(page).getByRole('link', { name: 'Início' }).focus();
    await page.keyboard.press('Tab');
    await expect(
      mainNav(page).getByRole('link', { name: 'Tarefas' }),
    ).toBeFocused();
    await expect(page.locator('[data-slot="tooltip-content"]')).toHaveText(
      'Tarefas',
    );
    expect(await violationsOf(page)).toEqual([]);
  });

  test('CA-11 collapses and opens by the shortcut', async ({ page }) => {
    await page.goto('/');
    await expectState(page, 'expanded');

    await until(page, 'collapsed', () => page.keyboard.press('Control+b'));
    await expectState(page, 'collapsed');

    await page.keyboard.press('Control+b');
    await expectState(page, 'expanded');
  });

  test('CA-12 the collapsed sidebar is remembered', async ({
    page,
    context,
  }) => {
    await page.goto('/');
    await until(page, 'collapsed', () => toggle(page, 'Recolher menu').click());
    await expectState(page, 'collapsed');

    // Every frame with the sidebar, before and after React hydrates: the
    // callbacks of requestAnimationFrame run before each paint.
    await page.addInitScript(() => {
      const frames: Frame[] = [];
      (window as unknown as Recorded).sidebarFrames = frames;
      const record = () => {
        const element = document.querySelector('[data-slot="sidebar"]');
        const container = document.querySelector(
          '[data-slot="sidebar-container"]',
        );
        if (element && container) {
          frames.push({
            state: element.getAttribute('data-state'),
            width: container.getBoundingClientRect().width,
          });
        }
        if (frames.length < 120) requestAnimationFrame(record);
      };
      requestAnimationFrame(record);
    });
    const messages: string[] = [];
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) {
        messages.push(message.text());
      }
    });
    page.on('pageerror', (error) => messages.push(error.message));
    // A slow network, near the "Slow 3G" of Chrome: the HTML arrives in
    // pieces, and the browser paints between them.
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 150,
      downloadThroughput: (400 * 1024) / 8,
      uploadThroughput: (400 * 1024) / 8,
    });

    for (let load = 0; load < 3; load++) {
      await page.reload();
      await expect(toggle(page, 'Abrir menu')).toBeVisible();
      await page.waitForLoadState('networkidle');
      const frames = await page.evaluate(
        () => (window as unknown as Recorded).sidebarFrames,
      );
      expect(frames.length).toBeGreaterThan(0);
      // No frame shows it open, nor on its way from open.
      expect(
        frames.filter(
          ({ state, width }) =>
            state !== 'collapsed' || width !== WIDTHS.collapsed,
        ),
      ).toEqual([]);
    }

    // Still collapsed once React took the page over.
    await expectState(page, 'collapsed');
    // And the button works from the state it read: one click opens it.
    await toggle(page, 'Abrir menu').click();
    await expectState(page, 'expanded');
    expect(messages).toEqual([]);
  });
});
