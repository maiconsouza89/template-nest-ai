// Manual check of CA-10..CA-14 against a running web (outside the e2e suite).
import { createRequire } from 'node:module';
const require = createRequire(
  '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/002-redesign-saas/04-recolher-e-celular/apps/web/package.json',
);
const { chromium } = require('@playwright/test');

// Needs the web on BASE (default: the standalone build on 3916) against the
// fake API on 4915.
const BASE = process.env.BASE ?? 'http://localhost:3916';
const OUT = '/tmp/claude-1000/s/590930015432/scratchpad/v04';
const which = process.argv[2];
let failures = 0;
const check = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${extra ? ' — ' + extra : ''}`);
  if (!ok) failures++;
};

const browser = await chromium.launch();
const context = await browser.newContext({
  baseURL: BASE,
  viewport: { width: 1440, height: 900 },
});
const page = await context.newPage();
const messages = [];
page.on('console', (m) => {
  if (['error', 'warning'].includes(m.type())) messages.push(`${m.type()}: ${m.text()}`);
});
page.on('pageerror', (e) => messages.push(`pageerror: ${e.message}`));

async function signIn() {
  await fetch('http://127.0.0.1:4915/__auth', { method: 'DELETE' });
  await page.goto('/login');
  await page.getByLabel('Email').fill('ana@example.com');
  await page.getByLabel('Senha').fill('senha-da-ana-123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('complementary', { name: 'Menu lateral' }).getByText('ana@example.com').waitFor();
}
const state = () =>
  page.locator('aside [data-slot="sidebar"]').getAttribute('data-state');
const width = async () =>
  (await page.locator('aside [data-slot="sidebar-container"]').boundingBox())?.width;
const settle = () => page.waitForTimeout(400);

await signIn();
await page.goto('/');
await page.waitForLoadState('networkidle');

if (which === 'desktop') {
  check('CA-10 starts expanded', (await state()) === 'expanded', `width ${await width()}`);
  await page.getByRole('banner').getByRole('button', { name: 'Recolher menu', exact: true }).click();
  await settle();
  check('CA-10 collapsed after click', (await state()) === 'collapsed', `width ${await width()}`);
  check('CA-10 width 48', (await width()) === 48);
  // Names of the items are not visible: the label span is clipped by the 32px button.
  const nav = page.getByRole('navigation', { name: 'Navegação principal' });
  for (const name of ['Início', 'Tarefas', 'Organização']) {
    const link = nav.getByRole('link', { name });
    const box = await link.boundingBox();
    const clipped = await link.evaluate((el) => {
      const span = [...el.querySelectorAll('span')].find((s) => s.textContent.trim());
      if (!span) return 'no-span';
      const l = el.getBoundingClientRect();
      const s = span.getBoundingClientRect();
      const visibleWidth = Math.max(0, Math.min(l.right, s.right) - Math.max(l.left, s.left));
      return { visibleWidth, overflow: getComputedStyle(el).overflow };
    });
    check(`CA-10 "${name}" icon only`, box.width === 32 && clipped.visibleWidth === 0 && clipped.overflow === 'hidden', JSON.stringify({ w: box.width, ...clipped }));
  }
  await nav.getByRole('link', { name: 'Início' }).focus();
  await page.keyboard.press('Tab');
  const tip = page.locator('[data-slot="tooltip-content"]');
  await tip.waitFor();
  check('CA-10 tooltip Tarefas on focus', (await tip.textContent()) === 'Tarefas');
  await page.screenshot({ path: `${OUT}/desktop-collapsed-tooltip.png` });
  check('CA-10 toggle renamed Abrir menu', await page.getByRole('banner').getByRole('button', { name: 'Abrir menu', exact: true }).isVisible());

  // CA-11: expand back, then Ctrl+B twice.
  await page.getByRole('banner').getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await settle();
  check('CA-11 expanded again', (await state()) === 'expanded');
  await page.locator('main').click({ position: { x: 5, y: 5 } }).catch(() => {});
  await page.keyboard.press('Control+b');
  await settle();
  check('CA-11 Ctrl+B collapses', (await state()) === 'collapsed', `width ${await width()}`);
  await page.keyboard.press('Control+b');
  await settle();
  check('CA-11 Ctrl+B again expands', (await state()) === 'expanded', `width ${await width()}`);
  await page.keyboard.press('Meta+b');
  await settle();
  check('CA-11 Meta+B collapses', (await state()) === 'collapsed');

  // CA-12: collapsed, reload, record every rAF until hydration.
  const cookies = await context.cookies();
  const c = cookies.find((x) => x.name === 'sidebar_state');
  check('CA-12 cookie sidebar_state=false, 1 year, Lax', c?.value === 'false' && c.sameSite === 'Lax' && c.expires - Date.now() / 1000 > 360 * 86400, JSON.stringify(c));
  await page.addInitScript(() => {
    window.__frames = [];
    const tick = () => {
      const s = document.querySelector('[data-slot="sidebar"]');
      const k = document.querySelector('[data-slot="sidebar-container"]');
      if (s && k) window.__frames.push({ state: s.getAttribute('data-state'), width: k.getBoundingClientRect().width });
      if (window.__frames.length < 30) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  messages.length = 0;
  await page.reload();
  await page.waitForLoadState('networkidle');
  await settle();
  const frames = await page.evaluate(() => window.__frames);
  check('CA-12 every recorded frame collapsed at 48px', frames.length > 0 && frames.every((f) => f.state === 'collapsed' && f.width === 48), `${frames.length} frames: ${frames.map((f) => f.state[0] + f.width).join(',')}`);
  check('CA-12 collapsed after hydration', (await state()) === 'collapsed');
  check('CA-12 toggle says Abrir menu', await page.getByRole('banner').getByRole('button', { name: 'Abrir menu', exact: true }).isVisible());
  await page.screenshot({ path: `${OUT}/desktop-collapsed-reload.png` });
  check('CA-12 no console error/warning on reload (dev mode)', messages.length === 0, messages.join(' | '));
  // Without JavaScript: open, links work.
  const noJs = await browser.newContext({ baseURL: BASE, viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  await noJs.addCookies(await context.cookies());
  const p2 = await noJs.newPage();
  await p2.goto('/');
  const s2 = await p2.locator('aside [data-slot="sidebar"]').getAttribute('data-state');
  check('no-JS: sidebar stays open', s2 === 'expanded', s2);
  await p2.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Tarefas' }).click();
  await p2.waitForURL('**/tasks');
  check('no-JS: link Tarefas navigates', p2.url().endsWith('/tasks'));
  // reset cookie to open for the next runs
  await context.addCookies([{ name: 'sidebar_state', value: 'true', url: BASE }]);
}

if (which === 'phone') {
  await context.addCookies([{ name: 'sidebar_state', value: 'true', url: BASE }]);
  await page.setViewportSize({ width: 390, height: 844 });
  messages.length = 0;
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const bar = page.getByRole('banner');
  check('CA-13 bar has Abrir menu', await bar.getByRole('button', { name: 'Abrir menu', exact: true }).isVisible());
  check('CA-13 bar shows Acme', (await bar.innerText()).includes('Acme'), JSON.stringify(await bar.innerText()));
  check('CA-13 desktop sidebar not visible', !(await page.getByRole('navigation', { name: 'Navegação principal' }).isVisible()));
  await page.screenshot({ path: `${OUT}/phone-bar.png` });
  await bar.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Menu lateral' });
  await dialog.waitFor();
  await page.waitForTimeout(1500);
  const box = await dialog.boundingBox();
  console.log(`INFO CA-14 panel width ${box.width}px (Figma 288; the old account menu of the footer overflows it, see the review)`);
  await page.screenshot({ path: `${OUT}/phone-panel.png` });
  await dialog.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Tarefas' }).click();
  await page.waitForURL('**/tasks');
  await settle();
  check('CA-14 URL is /tasks', new URL(page.url()).pathname === '/tasks');
  check('CA-14 panel closed', (await page.getByRole('dialog', { name: 'Menu lateral' }).count()) === 0);
  // Reopen and tap the link of the page in sight: closes too.
  await bar.getByRole('button', { name: 'Abrir menu', exact: true }).click();
  await dialog.waitFor();
  await dialog.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Tarefas' }).click();
  await settle();
  check('CA-14 tap on current page closes too', (await page.getByRole('dialog', { name: 'Menu lateral' }).count()) === 0);
  check('phone: no console error/warning', messages.length === 0, messages.join(' | '));
}

await browser.close();
console.log(failures === 0 ? 'ALL OK' : `${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
