// A probe, not a test of the suite: copy it to `apps/web/test/e2e/`, run it
// and take it out. Delays the frame in which Base UI starts the transition of
// the panel of the menu, as a busy machine does, and runs axe as the CA-21 of
// `shell-a11y.e2e-spec.ts` does. Prints what axe found, by the delay.
import { expect, test } from '@playwright/test';
import {
  menuDrawer,
  phoneMenuButton,
  resetAuth,
  setApiState,
  signInOnThePhone,
  storeTheme,
  violationsOf,
} from './support';

test('axe on a panel that begins to fade in late', async ({ page }) => {
  test.setTimeout(600_000);
  await setApiState('ok');
  await resetAuth();
  await storeTheme(page, 'dark');
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      request(() => {
        const delay = Number(document.documentElement.dataset.delay ?? 0);
        if (delay) setTimeout(() => callback(performance.now()), delay);
        else callback(performance.now());
      });
  });
  await signInOnThePhone(page);
  await page.goto('/');
  let failures = 0;
  let runs = 0;
  for (let delay = 0; delay <= 500; delay += 20) {
    await page.evaluate((value) => {
      document.documentElement.dataset.delay = String(value);
    }, delay);
    await expect(async () => {
      await phoneMenuButton(page).click();
      await expect(menuDrawer(page)).toBeVisible({ timeout: 1_000 });
    }).toPass();
    const violations = await violationsOf(page);
    runs++;
    if (violations.length) failures++;
    console.log(
      `${delay}ms:`,
      violations
        .flatMap(({ id, nodes }) =>
          nodes.map(({ any }) => `${id} ${any[0]?.data?.contrastRatio}`),
        )
        .join(', ') || 'no violation',
    );
    await page.keyboard.press('Escape');
    await expect(menuDrawer(page)).toBeHidden();
  }
  console.log(`${failures} of ${runs} failed`);
});
