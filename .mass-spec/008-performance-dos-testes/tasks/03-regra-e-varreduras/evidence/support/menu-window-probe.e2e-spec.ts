// A probe, not a test of the suite: copy it to `apps/web/test/e2e/`, run it
// and take it out. Opens the panel of the menu, on the phone and in the dark
// theme, `RUNS` times. At the moment `violationsOf()` starts, right after
// `toBeVisible()`, reads what `document.getAnimations()` has and the state of
// the panel; and, after `animationsEnd()`, the opacity axe would read.
import { expect, test } from '@playwright/test';
import {
  animationsEnd,
  menuDrawer,
  phoneMenuButton,
  resetAuth,
  setApiState,
  signInOnThePhone,
  storeTheme,
} from './support';

const RUNS = Number(process.env.RUNS ?? 300);

test('the window before the transition of the panel', async ({ page }) => {
  test.setTimeout(900_000);
  await setApiState('ok');
  await resetAuth();
  await storeTheme(page, 'dark');
  await signInOnThePhone(page);
  await page.goto('/');
  const reads: Record<string, number> = {};
  for (let run = 0; run < RUNS; run++) {
    await expect(async () => {
      await phoneMenuButton(page).click();
      await expect(menuDrawer(page)).toBeVisible({ timeout: 1_000 });
    }).toPass();
    const before = await page.evaluate(() => {
      const panel = document.querySelector('[role=dialog]')!;
      const animations = document
        .getAnimations()
        .map((animation) =>
          (animation.effect as KeyframeEffect).target === panel
            ? 'of the panel'
            : 'of another element',
        );
      return [
        panel.hasAttribute('data-starting-style')
          ? 'not begun (data-starting-style)'
          : 'begun',
        `animations: ${[...new Set(animations)].sort().join(', ') || 'none'}`,
      ].join('; ');
    });
    await animationsEnd(page);
    const opacity = await page.evaluate(() =>
      Number(getComputedStyle(document.querySelector('[role=dialog]')!).opacity),
    );
    const read = `${before}; opacity after the wait: ${opacity === 1 ? '1' : 'under 1'}`;
    reads[read] = (reads[read] ?? 0) + 1;
    await page.keyboard.press('Escape');
    await expect(menuDrawer(page)).toBeHidden();
  }
  console.log(JSON.stringify(reads, null, 2));
});
