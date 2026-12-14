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

test.beforeEach(async ({ page }) => {
  await setApiState('ok');
  await resetAuth();
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
});

// The width of the sidebar in each state: collapsed, the strip of icons.
const WIDTHS = { collapsed: 48, expanded: 256 };
type State = keyof typeof WIDTHS;

// The sidebar itself, the element the shadcn component marks with its state.
const sidebarState = (page: Page) =>
  sidebar(page).locator('[data-slot="sidebar"]');

const sidebarWidth = async (page: Page) =>
  (await sidebar(page).locator('[data-slot="sidebar-container"]').boundingBox())
    ?.width;

const toggle = (page: Page, name: string) =>
  page.getByRole('banner').getByRole('button', { name, exact: true });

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

  test('CA-12 the collapsed sidebar is remembered', async ({ page }) => {
    await page.goto('/');
    await until(page, 'collapsed', () => toggle(page, 'Recolher menu').click());
    await expectState(page, 'collapsed');

    // What the first frame of the sidebar shows, before React hydrates.
    await page.addInitScript(() => {
      const record = () => {
        const element = document.querySelector('[data-slot="sidebar"]');
        const container = document.querySelector(
          '[data-slot="sidebar-container"]',
        );
        if (!element || !container) return requestAnimationFrame(record);
        (window as unknown as Record<string, unknown>).firstFrame = {
          state: element.getAttribute('data-state'),
          width: container.getBoundingClientRect().width,
        };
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

    await page.reload();

    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as Record<string, unknown>).firstFrame,
        ),
      )
      .toEqual({ state: 'collapsed', width: WIDTHS.collapsed });
    // Still collapsed once React took the page over.
    await page.waitForLoadState('networkidle');
    await expect(toggle(page, 'Abrir menu')).toBeVisible();
    await expectState(page, 'collapsed');
    // And the button works from the state it read: one click opens it.
    await toggle(page, 'Abrir menu').click();
    await expectState(page, 'expanded');
    expect(messages).toEqual([]);
  });
});
