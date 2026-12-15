// Exercises one scenario of the spec 002-redesign-saas against the REAL
// stack: the NestJS API (PostgreSQL, Mailpit) on :4000 and the production
// build of the web (standalone server) on :3000.
// Usage: node exercise.mjs CA-NN
// The accounts it needs are created through the API and kept in a state
// file in STATE_DIR. Exits 0 only when every check of the scenario holds.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const REPO = '/home/ubuntu/projects/pessoal/template-nest-ai';
const require = createRequire(join(REPO, 'apps/web/package.json'));
const { chromium } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');

const API = 'http://localhost:4000';
const WEB = 'http://localhost:3000';
const MAILPIT = 'http://localhost:8025';
const PASSWORD = 'senha-forte-do-teste-123';
const STATE_DIR = process.env.STATE_DIR ?? '/tmp/claude-1000/s/590930015432/scratchpad/real';
mkdirSync(STATE_DIR, { recursive: true });
const STATE = join(STATE_DIR, 'state.json');
const PACE = join(STATE_DIR, 'pace.json');
const SHOTS = join(STATE_DIR, 'shots');
mkdirSync(SHOTS, { recursive: true });
const scenario = process.argv[2];

// The --background of each theme, as the browser computes it (see
// apps/web/test/e2e/theme.e2e-spec.ts).
const BACKGROUNDS = {
  light: 'lab(98.1329 1.01522 1.98586)',
  dark: 'lab(4.43674 0.456363 1.14599)',
};
const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

const log = (...args) => console.log(...args);
class CheckFailed extends Error {}
function check(condition, message) {
  if (!condition) throw new CheckFailed(message);
  log(`ok: ${message}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ── pacing: login and register are limited to 10 a minute per IP ─────────
async function pace(kind) {
  const all = existsSync(PACE) ? JSON.parse(readFileSync(PACE, 'utf8')) : {};
  const now = Date.now();
  let stamps = (all[kind] ?? []).filter((t) => now - t < 61_000);
  if (stamps.length >= 8) {
    const wait = stamps[0] + 61_000 - now;
    log(`(waiting ${Math.ceil(wait / 1000)}s for the ${kind} limit)`);
    await sleep(wait);
    stamps = stamps.filter((t) => Date.now() - t < 61_000);
  }
  stamps.push(Date.now());
  all[kind] = stamps;
  writeFileSync(PACE, JSON.stringify(all));
}

// ── the API, from the server side of this script ──────────────────────────
async function api(method, path, { cookie, body } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'content-type': 'application/json' }),
      ...(cookie && { cookie }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = text;
  }
  return { status: response.status, json, headers: response.headers };
}

async function mailIds(email) {
  const r = await fetch(
    `${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`,
  );
  return ((await r.json()).messages ?? []).map((m) => m.ID);
}

async function mailToken(email, path, before = []) {
  for (let i = 0; i < 50; i++) {
    for (const id of await mailIds(email)) {
      if (before.includes(id)) continue;
      const m = await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();
      const found = new RegExp(`${path}\\?token=([A-Za-z0-9_\\-.%]+)`).exec(
        `${m.Text}\n${m.HTML}`,
      );
      if (found) return decodeURIComponent(found[1]);
    }
    await sleep(200);
  }
  throw new Error(`No email with ${path} to ${email}`);
}

async function register(email, extra) {
  await pace('register');
  const r = await api('POST', '/api/v1/auth/register', {
    body: { email, password: PASSWORD, ...extra },
  });
  if (r.status !== 201)
    throw new Error(`register ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json;
}

async function verify(email) {
  const token = await mailToken(email, '/verify-email');
  const r = await api('POST', '/api/v1/auth/email/verify', { body: { token } });
  if (r.status !== 200) throw new Error(`verify ${email}: ${r.status}`);
}

async function apiLogin(email) {
  await pace('login');
  const r = await api('POST', '/api/v1/auth/login', {
    body: { email, password: PASSWORD },
  });
  if (r.status !== 200)
    throw new Error(`login ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  const sid = r.headers.getSetCookie().find((c) => c.startsWith('__Host-sid='));
  return sid.split(';')[0];
}

async function organizationsOf(cookie) {
  const r = await api('GET', '/api/v1/organizations?limit=100', { cookie });
  return r.json.items;
}

async function invite(inviterCookie, organizationId, email) {
  const before = await mailIds(email);
  const r = await api(
    'POST',
    `/api/v1/organizations/${organizationId}/invitations`,
    { cookie: inviterCookie, body: { email, role: 'member' } },
  );
  if (r.status !== 201)
    throw new Error(`invite ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  return mailToken(email, '/accept-invitation', before);
}

async function acceptInvitation(cookie, token) {
  const r = await api('POST', '/api/v1/organizations/invitations/accept', {
    cookie,
    body: { token },
  });
  if (r.status !== 200)
    throw new Error(`accept: ${r.status} ${JSON.stringify(r.json)}`);
}

const tasksPath = (organizationId) =>
  `/api/v1/organizations/${organizationId}/tasks`;

async function createTask(cookie, organizationId, body) {
  const r = await api('POST', tasksPath(organizationId), { cookie, body });
  if (r.status !== 201)
    throw new Error(`create task: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json;
}

// ── the accounts every scenario can share ─────────────────────────────────
const RUN = Date.now().toString(36);
const fresh = (who) => `${who}-${RUN}@example.com`;

async function baseState() {
  if (existsSync(STATE)) {
    const state = JSON.parse(readFileSync(STATE, 'utf8'));
    for (const who of ['A', 'B']) {
      const me = await api('GET', '/api/v1/users/me', {
        cookie: state[who].cookie,
      });
      if (me.status !== 200) state[who].cookie = await apiLogin(state[who].email);
    }
    writeFileSync(STATE, JSON.stringify(state, null, 2));
    return state;
  }
  // A: only of Acme (ana-…@example.com, the initial "A").
  const A = { email: fresh('ana') };
  await register(A.email, { organizationName: 'Acme' });
  await verify(A.email);
  A.cookie = await apiLogin(A.email);
  A.acme = (await organizationsOf(A.cookie))[0].id;

  // B: owner of Beta and a member of the Acme of A.
  const B = { email: fresh('bruno') };
  await register(B.email, { organizationName: 'Beta' });
  await verify(B.email);
  B.cookie = await apiLogin(B.email);
  B.beta = (await organizationsOf(B.cookie))[0].id;
  await acceptInvitation(B.cookie, await invite(A.cookie, A.acme, B.email));

  // C: a member of no organization (joined Acme by an invitation, then left).
  const C = { email: fresh('carla') };
  await register(C.email, {
    invitationToken: await invite(A.cookie, A.acme, C.email),
  });
  const cCookie = await apiLogin(C.email);
  const left = await api(
    'DELETE',
    `/api/v1/organizations/${A.acme}/membership`,
    { cookie: cCookie },
  );
  if (left.status !== 204) throw new Error(`C leaves: ${left.status}`);

  const state = { A, B, C };
  writeFileSync(STATE, JSON.stringify(state, null, 2));
  return state;
}

// ── the browser ───────────────────────────────────────────────────────────
const sidebar = (page) =>
  page.getByRole('complementary', { name: 'Menu lateral' });
const mainNav = (page) =>
  page.getByRole('navigation', { name: 'Navegação principal' });
const main = (page) => page.getByRole('main');
const banner = (page) => page.getByRole('banner');
const field = (page, label) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });
const navLink = (page, name) =>
  mainNav(page).getByRole('link', { name, exact: true });
const switcher = (page) =>
  sidebar(page).getByRole('button', { name: /^Organização ativa: / });
const accountMenu = (page) =>
  sidebar(page).getByRole('button', { name: /^Menu da conta/ });
const chooser = (page) =>
  page.getByRole('dialog', { name: 'Escolha a organização' });
const sidebarEl = (page) => sidebar(page).locator('[data-slot="sidebar"]');
const sidebarWidth = async (page) =>
  (
    await sidebar(page)
      .locator('[data-slot="sidebar-container"]')
      .boundingBox()
  )?.width;
const toggle = (page, name) =>
  banner(page).getByRole('button', { name, exact: true });
const background = (page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const htmlClasses = (page) =>
  page.evaluate(() => [...document.documentElement.classList]);
const pathOf = (page) => new URL(page.url()).pathname;
const pathAndQuery = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search;
};

async function waitVisible(locator, timeout = 10_000) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

async function waitFor(predicate, timeout = 10_000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try {
      if (await predicate()) return true;
    } catch {
      // try again
    }
    await sleep(150);
  }
  return false;
}

/** Does `act` until `done`: before React hydrates, a click does nothing. */
async function until(act, done, tries = 20) {
  for (let i = 0; i < tries; i++) {
    await act();
    if (await waitFor(done, 1_000)) return true;
  }
  return false;
}

async function uiLogin(page, email, choose) {
  await pace('login');
  await page.goto(`${WEB}/login`);
  await field(page, 'Email').fill(email);
  await field(page, 'Senha').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
  if (choose) {
    check(await waitVisible(chooser(page)), 'the dialog "Escolha a organização" opens');
    await chooser(page).getByRole('button', { name: choose, exact: true }).click();
  }
  check(await waitVisible(accountMenu(page)), `signed in as ${email} (account menu in the sidebar)`);
}

async function violations(page) {
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map(({ finished }) => finished),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`);
}

async function openAccountMenu(page) {
  return until(
    () => accountMenu(page).click(),
    () => page.getByRole('menu').isVisible(),
  );
}

async function openThemeMenu(page) {
  check(await openAccountMenu(page), 'the account menu opens');
  await page.getByRole('menuitem', { name: 'Tema', exact: true }).click();
  check(
    await waitVisible(page.getByRole('menuitemradio', { name: 'Sistema', exact: true })),
    'the submenu "Tema" opens',
  );
}

// ── the scenarios ─────────────────────────────────────────────────────────
const scenarios = {
  async 'CA-01'({ page }, { A }) {
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(mainNav(page)), 'the page has the navigation "Navegação principal"');
    const links = (await mainNav(page).getByRole('link').allTextContents()).map((t) => t.trim());
    log('links:', JSON.stringify(links));
    check(JSON.stringify(links) === JSON.stringify(['Início', 'Tarefas', 'Organização']),
      'with the links "Início", "Tarefas" and "Organização", in this order');
    check(await waitVisible(sidebar(page).locator('[data-sidebar="header"]').getByText('Acme', { exact: true })),
      'the top of the sidebar shows "Acme"');
  },

  async 'CA-02'({ page }, { A }) {
    const task = await createTask(A.cookie, A.acme, { title: `Revisar o contrato ${RUN}` });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${task.id}`);
    check(await waitFor(async () => (await navLink(page, 'Tarefas').getAttribute('aria-current')) === 'page'),
      `in /tasks/${task.id}, "Tarefas" has aria-current="page"`);
    check((await navLink(page, 'Início').getAttribute('aria-current')) === null, '"Início" has no aria-current');
    check((await navLink(page, 'Organização').getAttribute('aria-current')) === null, '"Organização" has no aria-current');
  },

  async 'CA-03'({ page }, { A }) {
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitFor(async () => (await navLink(page, 'Organização').getAttribute('href')) === `/organizations/${A.acme}`),
      `"Organização" points to /organizations/${A.acme}`);
    await navLink(page, 'Organização').click();
    await page.waitForURL(`**/organizations/${A.acme}`);
    check(pathOf(page) === `/organizations/${A.acme}`, `the browser goes to /organizations/${A.acme}`);
  },

  async 'CA-04'({ page }, { B }) {
    await uiLogin(page, B.email, 'Acme');
    check(await waitVisible(sidebar(page).getByRole('button', { name: 'Organização ativa: Acme', exact: true })),
      'Acme is the active organization');
    check(await until(() => switcher(page).click(), () => page.getByRole('menu').isVisible()), 'the switcher opens its menu');
    const menu = page.getByRole('menu');
    const radios = (await menu.getByRole('menuitemradio').allTextContents()).map((t) => t.trim());
    log('organizations:', JSON.stringify(radios));
    check(radios.includes('Acme') && radios.includes('Beta') && radios.length === 2, 'the menu lists "Acme" and "Beta"');
    check((await menu.getByRole('menuitemradio', { name: 'Acme' }).getAttribute('aria-checked')) === 'true', '"Acme" checked');
    check((await menu.getByRole('menuitemradio', { name: 'Beta' }).getAttribute('aria-checked')) === 'false', '"Beta" not checked');
    const create = menu.getByRole('menuitem', { name: 'Criar organização' });
    const manage = menu.getByRole('menuitem', { name: 'Gerenciar organizações' });
    check((await create.getAttribute('href')) === '/organizations/new', '"Criar organização" leads to /organizations/new');
    check((await manage.getAttribute('href')) === '/organizations', '"Gerenciar organizações" leads to /organizations');
    await manage.click();
    await page.waitForURL('**/organizations');
    check(pathOf(page) === '/organizations', 'a click on "Gerenciar organizações" goes to /organizations');
  },

  async 'CA-05'({ page }, { A, B }) {
    const acmeTask = await createTask(A.cookie, A.acme, { title: `Tarefa da Acme ${RUN}` });
    const betaTask = await createTask(B.cookie, B.beta, { title: `Tarefa da Beta ${RUN}` });
    await uiLogin(page, B.email, 'Acme');
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(main(page).getByRole('link', { name: acmeTask.title })), 'in /tasks, the task of Acme is listed');
    check(await until(() => switcher(page).click(), () => page.getByRole('menu').isVisible()), 'the switcher opens');
    await page.getByRole('menu').getByRole('menuitemradio', { name: 'Beta' }).click();
    check(await waitVisible(sidebar(page).getByRole('button', { name: 'Organização ativa: Beta', exact: true })),
      'the top of the sidebar shows "Beta"');
    check(await waitVisible(main(page).getByRole('link', { name: betaTask.title })), 'the list shows the task of Beta');
    check((await main(page).getByRole('link', { name: acmeTask.title }).count()) === 0, 'and not the one of Acme');
    check(pathAndQuery(page) === '/tasks', 'the browser stays in /tasks');
  },

  async 'CA-06'({ page }, { C }) {
    await uiLogin(page, C.email);
    const button = sidebar(page).getByRole('button', { name: 'Organização ativa: Sem organização', exact: true });
    check(await waitVisible(button), 'the switcher is "Organização ativa: Sem organização"');
    check(await waitVisible(button.getByText('Sem organização', { exact: true })), 'it shows "Sem organização"');
    check(await until(() => button.click(), () => page.getByRole('menu').isVisible()), 'its menu opens');
    const items = (await page.getByRole('menu').getByRole('menuitem').allTextContents()).map((t) => t.trim());
    log('items:', JSON.stringify(items));
    check(JSON.stringify(items) === JSON.stringify(['Criar organização', 'Gerenciar organizações']),
      'the menu has only "Criar organização" and "Gerenciar organizações"');
    check((await page.getByRole('menu').getByRole('menuitemradio').count()) === 0, 'no organization in it');
  },

  async 'CA-07'({ page }, { C }) {
    await uiLogin(page, C.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitFor(async () => (await navLink(page, 'Tarefas').getAttribute('aria-current')) === 'page'), 'the navigation is read');
    await navLink(page, 'Organização').click();
    await page.waitForURL('**/organizations');
    check(pathOf(page) === '/organizations', 'a click on "Organização" goes to /organizations');
  },

  async 'CA-08'({ page }, { A }) {
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    const button = accountMenu(page);
    check(await waitVisible(button), 'the account menu at the bottom of the sidebar');
    check((await sidebar(page).locator('[data-sidebar="footer"]').getByRole('button', { name: /^Menu da conta/ }).count()) === 1,
      'it is in the footer of the sidebar');
    const avatar = (await button.locator('[data-slot="avatar"]').textContent()).trim();
    log('avatar:', avatar, '| button text:', (await button.textContent()).trim());
    check(avatar === 'A', 'the avatar shows "A"');
    check((await button.textContent()).includes(A.email), `the button shows ${A.email}`);
    check(await openAccountMenu(page), 'the menu opens');
    const items = (await page.getByRole('menu').getByRole('menuitem').allTextContents()).map((t) => t.trim());
    log('items:', JSON.stringify(items));
    check(JSON.stringify(items) === JSON.stringify(['Conta', 'Tema', 'Sair']), 'the items "Conta", "Tema" and "Sair"');
    check((await page.getByRole('menuitem', { name: 'Conta' }).getAttribute('href')) === '/account', '"Conta" leads to /account');
  },

  async 'CA-09'({ page, context }, { A }) {
    await uiLogin(page, A.email);
    const session = (await context.cookies()).find((c) => c.name === '__Host-Http-session');
    check(session !== undefined, 'the web has its session cookie');
    check(await openAccountMenu(page), 'the account menu opens');
    await page.getByRole('menuitem', { name: 'Sair' }).click();
    await page.waitForURL((url) => url.pathname === '/login');
    log('URL after Sair:', pathAndQuery(page));
    check(pathOf(page) === '/login', 'the browser goes to /login');
    check((await context.cookies()).every((c) => c.name !== '__Host-Http-session'), 'the session cookie is gone');
    await page.goto(`${WEB}/account`);
    check(pathAndQuery(page) === '/login?next=%2Faccount', 'a closed page sends to the login: the session ended');
  },

  async 'CA-10'({ page }, { A }) {
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    check(await waitFor(async () => (await sidebarEl(page).getAttribute('data-state')) === 'expanded'), 'the sidebar is open');
    check(await until(() => toggle(page, 'Recolher menu').click(),
      async () => (await sidebarEl(page).getAttribute('data-state')) === 'collapsed'), 'a click on "Recolher menu" collapses it');
    check(await waitFor(async () => (await sidebarWidth(page)) === 48), 'the sidebar is 48px wide');
    for (const link of await mainNav(page).getByRole('link').all()) {
      const name = (await link.textContent()).trim();
      const span = link.locator('span');
      check(await waitFor(async () => (await link.boundingBox())?.width === 32), `"${name}" shows only its icon (32px)`);
      const spanBox = await span.boundingBox();
      const linkBox = await link.boundingBox();
      // The button clips its overflow: the name starts at or past its right edge.
      check(!spanBox || spanBox.width === 0 || spanBox.x >= linkBox.x + linkBox.width - 0.5,
        `the name "${name}" is out of sight (clipped by the 32px button)`);
    }
    await navLink(page, 'Início').focus();
    await page.keyboard.press('Tab');
    check(await navLink(page, 'Tarefas').evaluate((el) => el === document.activeElement), '"Tarefas" is focused by the keyboard');
    const tooltip = page.locator('[data-slot="tooltip-content"]');
    check(await waitVisible(tooltip), 'a tooltip shows');
    check((await tooltip.textContent()).trim() === 'Tarefas', 'the tooltip says "Tarefas"');
  },

  async 'CA-11'({ page }, { A }) {
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    check(await waitFor(async () => (await sidebarEl(page).getAttribute('data-state')) === 'expanded'), 'the sidebar is open');
    check(await until(() => page.keyboard.press('Control+b'),
      async () => (await sidebarEl(page).getAttribute('data-state')) === 'collapsed'), 'Ctrl+B collapses it');
    check(await waitFor(async () => (await sidebarWidth(page)) === 48), 'collapsed: 48px');
    await page.keyboard.press('Control+b');
    check(await waitFor(async () => (await sidebarEl(page).getAttribute('data-state')) === 'expanded'), 'Ctrl+B again opens it');
    check(await waitFor(async () => (await sidebarWidth(page)) === 256), 'open: 256px');
  },

  async 'CA-12'({ page, context }, { A }) {
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    check(await until(() => toggle(page, 'Recolher menu').click(),
      async () => (await sidebarEl(page).getAttribute('data-state')) === 'collapsed'), 'collapsed by the button');
    await page.addInitScript(() => {
      const frames = [];
      window.sidebarFrames = frames;
      const record = () => {
        const element = document.querySelector('[data-slot="sidebar"]');
        const container = document.querySelector('[data-slot="sidebar-container"]');
        if (element && container) {
          frames.push({ state: element.getAttribute('data-state'), width: container.getBoundingClientRect().width });
        }
        if (frames.length < 120) requestAnimationFrame(record);
      };
      requestAnimationFrame(record);
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8,
    });
    for (let load = 0; load < 3; load++) {
      await page.reload();
      await page.waitForLoadState('networkidle');
      const frames = await page.evaluate(() => window.sidebarFrames);
      const bad = frames.filter(({ state, width }) => state !== 'collapsed' || width !== 48);
      log(`reload ${load + 1}: ${frames.length} frames with the sidebar, first ${JSON.stringify(frames[0])}, not collapsed: ${bad.length}`);
      check(frames.length > 0 && bad.length === 0, `reload ${load + 1}: every frame since the first shows it collapsed, 48px`);
    }
    check((await sidebarEl(page).getAttribute('data-state')) === 'collapsed', 'still collapsed after hydration');
  },

  async 'CA-13'({ page }, { A }) {
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.setViewportSize(PHONE);
    await page.goto(`${WEB}/`);
    check(await waitVisible(toggle(page, 'Abrir menu')), 'the top bar shows the button "Abrir menu"');
    check(await waitVisible(banner(page).getByText('Acme', { exact: true })), 'and "Acme"');
    check(!(await sidebarEl(page).isVisible()), 'the sidebar does not show');
    check(!(await mainNav(page).isVisible()), 'nor the main navigation');
    await page.screenshot({ path: join(SHOTS, 'CA-13-phone.png') });
  },

  async 'CA-14'({ page }, { A }) {
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.setViewportSize(PHONE);
    await page.goto(`${WEB}/`);
    const panel = page.getByRole('dialog', { name: 'Menu lateral' });
    check(await until(() => toggle(page, 'Abrir menu').click(), () => panel.isVisible()), 'a tap on "Abrir menu" opens the panel');
    await panel.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Tarefas' }).click();
    await page.waitForURL('**/tasks');
    check(pathOf(page) === '/tasks', 'a tap on "Tarefas" goes to /tasks');
    check(await waitFor(async () => (await panel.count()) === 0), 'the panel is closed');
  },

  async 'CA-15'({ page }, { A }) {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    check(await waitFor(async () => (await background(page)) === BACKGROUNDS.light), 'light theme to start (system, OS light)');
    let loads = 0;
    page.on('load', () => loads++);
    await openThemeMenu(page);
    check(await page.getByRole('menuitemradio', { name: 'Sistema', exact: true }).isChecked(), '"Sistema" is checked');
    await page.getByRole('menuitemradio', { name: 'Escuro', exact: true }).click();
    check(await waitFor(async () => (await background(page)) === BACKGROUNDS.dark), 'the page turns dark');
    check((await htmlClasses(page)).includes('dark'), '<html> has the class "dark"');
    check(loads === 0, 'without a reload');
  },

  async 'CA-16'({ page, context }, { A }) {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.setViewportSize(DESKTOP);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    await openThemeMenu(page);
    await page.getByRole('menuitemradio', { name: 'Escuro', exact: true }).click();
    check(await waitFor(async () => (await background(page)) === BACKGROUNDS.dark), 'chose Escuro');
    await context.clearCookies();
    const visit = await context.newPage();
    await visit.emulateMedia({ colorScheme: 'light' });
    await visit.addInitScript(() => {
      const frames = [];
      window.themeFrames = frames;
      const record = () => {
        if (document.body) {
          frames.push({ classes: document.documentElement.className, background: getComputedStyle(document.body).backgroundColor });
        }
        if (frames.length < 120) requestAnimationFrame(record);
      };
      requestAnimationFrame(record);
    });
    const cdp = await context.newCDPSession(visit);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 150, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (400 * 1024) / 8,
    });
    await visit.goto(`${WEB}/login`, { waitUntil: 'commit' });
    await visit.waitForFunction(() => document.body !== null);
    await visit.screenshot({ path: join(SHOTS, 'CA-16-first-paint-login.png') });
    for (let load = 0; load < 3; load++) {
      if (load > 0) await visit.reload();
      await visit.waitForLoadState('networkidle');
      check(pathOf(visit) === '/login', 'the page is /login');
      const frames = await visit.evaluate(() => window.themeFrames);
      const bad = frames.filter(({ classes, background }) => !classes.split(' ').includes('dark') || background !== BACKGROUNDS.dark);
      log(`load ${load + 1}: ${frames.length} frames, first ${JSON.stringify(frames[0])}, not dark: ${bad.length}`);
      check(frames.length > 0 && bad.length === 0, `load ${load + 1}: every frame since the first is dark`);
    }
  },

  async 'CA-17'({ page }, { A }) {
    await page.emulateMedia({ colorScheme: 'light' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    check(await page.evaluate(() => localStorage.getItem('theme')) === null, 'the theme is Sistema (no choice kept)');
    check(await waitFor(async () => (await background(page)) === BACKGROUNDS.light), 'light with the OS light');
    let loads = 0;
    page.on('load', () => loads++);
    await page.emulateMedia({ colorScheme: 'dark' });
    check(await waitFor(async () => (await background(page)) === BACKGROUNDS.dark), 'dark once the OS turns dark');
    check(loads === 0, 'without a reload');
  },

  async 'CA-18'({ page }, { A }) {
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/`);
    check(await waitVisible(page.getByRole('heading', { level: 1, name: 'Olá!' })), 'the title "Olá!"');
    check(await waitVisible(main(page).getByText(A.email, { exact: true })), `and ${A.email}`);
    const link = main(page).getByRole('link', { name: /^Ver a saúde da API/ });
    check((await link.getAttribute('href')) === '/health', 'the link "Ver a saúde da API" leads to /health');
    await link.click();
    await page.waitForURL('**/health');
    check(pathOf(page) === '/health', 'a click goes to /health');
  },

  async 'CA-19'({ page }) {
    const response = await fetch(`${WEB}/`, { redirect: 'manual' });
    log('GET / without a cookie:', response.status, response.headers.get('location'));
    check([307, 308].includes(response.status) && response.headers.get('location').startsWith('/login'),
      'the server answers / with a redirect to the login');
    await page.goto(`${WEB}/`);
    log('URL:', pathAndQuery(page));
    check(pathOf(page) === '/login', 'the browser goes to /login');
  },

  async 'CA-20'({ page }) {
    for (const path of ['/login', '/register', '/forgot-password', '/health']) {
      await page.goto(`${WEB}${path}`);
      check(await waitVisible(page.getByRole('heading', { level: 1 })), `${path}: shows its page`);
      check((await mainNav(page).count()) === 0, `${path}: no "Navegação principal"`);
      check((await sidebar(page).count()) === 0, `${path}: no sidebar`);
      check((await page.getByRole('button', { name: /^Menu da conta/ }).count()) === 0, `${path}: no account menu`);
    }
  },

  async 'CA-21'(_, { A }, browser) {
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
      const page = await context.newPage();
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme);
      await page.setViewportSize(DESKTOP);
      await uiLogin(page, A.email);
      await page.goto(`${WEB}/`);
      check(await waitVisible(page.getByRole('heading', { level: 1, name: 'Olá!' })), `${theme}: the home`);
      check((await htmlClasses(page)).includes(theme), `${theme}: <html> in the theme`);
      let v = await violations(page);
      log(`${theme}, 1440, open:`, JSON.stringify(v));
      check(v.length === 0, `${theme}: no violation at 1440px with the sidebar open`);
      check(await until(() => toggle(page, 'Recolher menu').click(),
        async () => (await sidebarEl(page).getAttribute('data-state')) === 'collapsed'), `${theme}: collapsed`);
      v = await violations(page);
      log(`${theme}, 1440, collapsed:`, JSON.stringify(v));
      check(v.length === 0, `${theme}: no violation at 1440px with the sidebar collapsed`);
      await toggle(page, 'Abrir menu').click();
      await page.setViewportSize(PHONE);
      const panel = page.getByRole('dialog', { name: 'Menu lateral' });
      check(await until(() => toggle(page, 'Abrir menu').click(), () => panel.isVisible()), `${theme}: the panel opens at 390px`);
      v = await violations(page);
      log(`${theme}, 390, panel:`, JSON.stringify(v));
      check(v.length === 0, `${theme}: no violation at 390px with the panel open`);
      await context.close();
    }
  },

  async 'CA-22'({ page }) {
    await page.goto(`${WEB}/login`);
    await main(page).getByRole('link', { name: 'Criar conta' }).click();
    await page.waitForURL('**/register');
    check(pathOf(page) === '/register', 'a click on "Criar conta" goes to /register');
    const signIn = main(page).getByRole('link', { name: 'Entrar' });
    check((await signIn.getAttribute('href')) === '/login', 'the link "Entrar" leads to /login');
    await signIn.click();
    await page.waitForURL('**/login');
    check(pathOf(page) === '/login', 'its click goes back to /login');
  },
};

const run = scenarios[scenario];
if (!run) {
  console.error(`Unknown scenario ${scenario}`);
  process.exit(2);
}
const browser = await chromium.launch();
try {
  const state = scenario === 'CA-19' || scenario === 'CA-20' || scenario === 'CA-22' ? {} : await baseState();
  const context = await browser.newContext();
  const page = await context.newPage();
  log(`${scenario} against the real stack (API ${API}, web ${WEB})`);
  await run({ page, context }, state, browser);
  log(`${scenario}: every check holds`);
} catch (error) {
  console.error(error instanceof CheckFailed ? `FAILED: ${error.message}` : error);
  process.exitCode = 1;
} finally {
  await browser.close();
}
