// CA-12, verifier round 02: under a throttled network, records the sidebar in
// every animation frame from the start of the document until React has
// hydrated it (and 30 frames more), with no cap before hydration. A load fails
// if any frame had the sidebar container with a state other than collapsed or
// a width other than 48px. Also checks the console for hydration warnings.
// Usage: node ca-12-all-frames.mjs <base url> <fake api url> <kbps> <runs>
import { createRequire } from 'node:module';
const require = createRequire(
  '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/04-recolher-e-celular/apps/web/package.json',
);
const { chromium } = require('@playwright/test');
const [BASE, API, KBPS_ARG, RUNS_ARG] = process.argv.slice(2);
const KBPS = Number(KBPS_ARG ?? 400);
const RUNS = Number(RUNS_ARG ?? 5);

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const messages = [];
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) messages.push(`${m.type()}: ${m.text()}`);
});
page.on('pageerror', (e) => messages.push(`pageerror: ${e.message}`));

await fetch(`${API}/__auth`, { method: 'DELETE' });
await page.goto('/login');
await page.getByLabel('Email').fill('ana@example.com');
await page.getByLabel('Senha').fill('senha-da-ana-123');
await page.getByRole('button', { name: 'Entrar' }).click();
await page.getByRole('complementary', { name: 'Menu lateral' }).getByText('ana@example.com').waitFor();
// Collapse it the way a person does: the button of the top bar.
const collapse = page.getByRole('banner').getByRole('button', { name: 'Recolher menu', exact: true });
for (let i = 0; i < 20; i++) {
  await collapse.click().catch(() => {});
  await page.waitForTimeout(300);
  if ((await page.locator('aside [data-slot="sidebar"]').getAttribute('data-state')) === 'collapsed') break;
}
const cookie = (await context.cookies()).find((c) => c.name === 'sidebar_state');
console.log(`cookie after the click: ${JSON.stringify(cookie)}`);

await page.addInitScript(() => {
  const log = { frames: [], hydratedAt: null };
  window.__ca12 = log;
  let after = 0;
  const tick = () => {
    const s = document.querySelector('[data-slot="sidebar"]');
    const k = document.querySelector('[data-slot="sidebar-container"]');
    if (s && k) {
      log.frames.push({ state: s.getAttribute('data-state'), width: k.getBoundingClientRect().width });
      const hydrated = Object.keys(s).some((key) => key.startsWith('__reactFiber'));
      if (hydrated && log.hydratedAt === null) log.hydratedAt = log.frames.length;
    }
    if (log.hydratedAt === null || after++ < 30) requestAnimationFrame(tick);
    else log.done = true;
  };
  requestAnimationFrame(tick);
});
const cdp = await context.newCDPSession(page);
await cdp.send('Network.enable');
if (KBPS > 0) {
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 150, downloadThroughput: (KBPS * 1024) / 8, uploadThroughput: (KBPS * 1024) / 8,
  });
}
let bad = 0;
messages.length = 0;
for (let i = 0; i < RUNS; i++) {
  await page.reload();
  await page.waitForFunction(() => window.__ca12?.done === true, null, { timeout: 120_000 });
  const log = await page.evaluate(() => window.__ca12);
  const wrong = log.frames.filter((f) => f.state !== 'collapsed' || f.width !== 48);
  if (wrong.length) bad++;
  console.log(`load ${i}: ${log.frames.length} frames with the sidebar, hydrated at frame ${log.hydratedAt}, frames not collapsed at 48px: ${wrong.length}${wrong.length ? ' ' + JSON.stringify(wrong.slice(0, 5)) : ''}`);
}
const finalState = await page.locator('aside [data-slot="sidebar"]').getAttribute('data-state');
const label = await page.getByRole('banner').getByRole('button', { name: 'Abrir menu', exact: true }).count();
console.log(`after the last load: data-state=${finalState}, toggle "Abrir menu": ${label}`);
console.log(`console errors/warnings: ${messages.length ? messages.join(' | ') : 'none'}`);
console.log(`${KBPS} kbps: ${bad}/${RUNS} loads had a frame with the sidebar not collapsed at 48px`);
await browser.close();
process.exit(bad || messages.length || finalState !== 'collapsed' || label !== 1 ? 1 : 0);
