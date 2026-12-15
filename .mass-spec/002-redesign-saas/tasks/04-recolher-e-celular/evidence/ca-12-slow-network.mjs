// CA-12 under a slow network: was the sidebar painted expanded before the
// inline script collapsed it? Compares first-contentful-paint with the time
// the inline script changed data-state, and takes a screencast frame list.
import { createRequire } from 'node:module';
const require = createRequire(
  '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/04-recolher-e-celular/apps/web/package.json',
);
const { chromium } = require('@playwright/test');
const BASE = process.argv[2];
const KBPS = Number(process.argv[3] ?? 400);
const RUNS = Number(process.argv[4] ?? 5);
const OUT = '/tmp/claude-1000/s/590930015432/scratchpad/v04';

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await fetch('http://127.0.0.1:4915/__auth', { method: 'DELETE' });
await page.goto('/login');
await page.getByLabel('Email').fill('ana@example.com');
await page.getByLabel('Senha').fill('senha-da-ana-123');
await page.getByRole('button', { name: 'Entrar' }).click();
await page.getByRole('complementary', { name: 'Menu lateral' }).getByText('ana@example.com').waitFor();
await context.addCookies([{ name: 'sidebar_state', value: 'false', url: BASE }]);
await page.addInitScript(() => {
  window.__log = { collapsedAt: null, sidebarAt: null, paints: [] };
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) window.__log.paints.push([e.name, Math.round(e.startTime)]);
  }).observe({ type: 'paint', buffered: true });
  new MutationObserver((records) => {
    for (const r of records) {
      for (const n of r.addedNodes) {
        if (n.nodeType === 1 && n.matches?.('[data-slot="sidebar"]') && window.__log.sidebarAt === null) {
          window.__log.sidebarAt = Math.round(performance.now());
        }
      }
      if (r.type === 'attributes' && r.target.matches?.('[data-slot="sidebar"]') && r.target.getAttribute('data-state') === 'collapsed' && window.__log.collapsedAt === null) {
        window.__log.collapsedAt = Math.round(performance.now());
      }
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
});
const cdp = await context.newCDPSession(page);
await cdp.send('Network.enable');
if (KBPS > 0) {
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (KBPS * 1024) / 8, uploadThroughput: (KBPS * 1024) / 8 });
}
let bad = 0;
for (let i = 0; i < RUNS; i++) {
  const shots = [];
  if (true) {
    cdp.removeAllListeners('Page.screencastFrame');
    cdp.on('Page.screencastFrame', async (f) => {
      shots.push(f.data);
      await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
  }
  await page.reload();
  await page.waitForLoadState('load');
  await page.waitForTimeout(500);
  await cdp.send('Page.stopScreencast');
  const log = await page.evaluate(() => window.__log);
  const fcp = log.paints.find(([n]) => n === 'first-paint')?.[1];
  const paintedExpanded = fcp !== undefined && log.collapsedAt !== null && fcp < log.collapsedAt;
  if (paintedExpanded) { bad++; const fs = await import('node:fs'); shots.slice(0, 8).forEach((d, k) => fs.writeFileSync(`${OUT}/slow-${KBPS}-run${i}-frame${k}.png`, Buffer.from(d, 'base64'))); }
  console.log(`run ${i}: sidebar in DOM at ${log.sidebarAt}ms, collapsed by script at ${log.collapsedAt}ms, paints ${JSON.stringify(log.paints)} -> ${paintedExpanded ? 'PAINTED EXPANDED FIRST' : 'ok'}`);
}
console.log(`${KBPS} kbps: ${bad}/${RUNS} loads painted the sidebar expanded before collapsing it`);
await browser.close();
process.exit(bad ? 1 : 0);
