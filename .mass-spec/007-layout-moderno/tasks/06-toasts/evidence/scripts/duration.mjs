import { createRequire } from 'node:module';
const require = createRequire('/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/06-toasts/apps/web/package.json');
const { chromium } = require('@playwright/test');
const B = 'http://localhost:3936';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${B}/login`);
await page.getByLabel('Email', { exact: true }).fill('ana@example.com');
await page.getByLabel('Senha', { exact: true }).fill('senha-da-ana-123');
await page.getByRole('button', { name: 'Entrar' }).click();
await page.waitForURL(/\/account|\/tasks|\/organizations/);
await page.mouse.move(10, 10);
await page.goto(`${B}/tasks?q=x&notice=task-deleted&title=Medir`);
const t = await page.evaluate(() => new Promise((resolve) => {
  let added, removing;
  const obs = new MutationObserver(() => {
    const el = document.querySelector('[data-sonner-toast]');
    if (el && !added) added = performance.now();
    if (el && el.getAttribute('data-removed') === 'true' && !removing) removing = performance.now();
    if (!el && added) { obs.disconnect(); resolve({ dismissStartsMs: Math.round(removing - added), goneMs: Math.round(performance.now() - added) }); }
  });
  obs.observe(document.body, { subtree: true, childList: true, attributes: true });
  const el = document.querySelector('[data-sonner-toast]'); if (el) added = performance.now();
}));
console.log(JSON.stringify(t), 'URL after:', page.url());
await browser.close();
process.exit(t.dismissStartsMs >= 4900 && t.dismissStartsMs <= 5600 ? 0 : 1);
