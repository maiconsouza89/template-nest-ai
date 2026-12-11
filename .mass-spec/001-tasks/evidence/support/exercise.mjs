// Exercises one scenario of the spec 001-tasks against the REAL stack:
// the NestJS API (PostgreSQL, Mailpit) on :4000 and the built web on :3000.
// Usage: node exercise.mjs CA-NN
// Accounts and organizations it needs are created through the API and kept
// in state.json beside this file; scenarios that change memberships create
// their own accounts. Exits 0 only when every check of the scenario holds.
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = '/home/ubuntu/projects/pessoal/template-nest-ai';
const require = createRequire(join(REPO, 'apps/web/package.json'));
const { chromium } = require('@playwright/test');

const API = 'http://localhost:4000';
const WEB = 'http://localhost:3000';
// A second web, the same build, whose API_URL points to a closed port.
const WEB_API_DOWN = 'http://localhost:3002';
const MAILPIT = 'http://localhost:8025';
const PASSWORD = 'senha-forte-do-teste-123';
const STATE = join(HERE, 'state.json');
const PACE = join(HERE, 'pace.json');
const scenario = process.argv[2];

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

/** The token of the newest email to `email` with a link to `path`, not in `before`. */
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
  if (r.status !== 201) throw new Error(`register ${email}: ${r.status} ${JSON.stringify(r.json)}`);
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
  if (r.status !== 200) throw new Error(`login ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  const sid = r.headers.getSetCookie().find((c) => c.startsWith('__Host-sid='));
  return sid.split(';')[0];
}

async function organizationsOf(cookie) {
  const r = await api('GET', '/api/v1/organizations?limit=100', { cookie });
  return r.json.items;
}

/** `inviter` invites `email` to `organizationId`; the token of the link. */
async function invite(inviterCookie, organizationId, email) {
  const before = await mailIds(email);
  const r = await api('POST', `/api/v1/organizations/${organizationId}/invitations`, {
    cookie: inviterCookie,
    body: { email, role: 'member' },
  });
  if (r.status !== 201) throw new Error(`invite ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  return mailToken(email, '/accept-invitation', before);
}

async function acceptInvitation(cookie, token) {
  const r = await api('POST', '/api/v1/organizations/invitations/accept', {
    cookie,
    body: { token },
  });
  if (r.status !== 200) throw new Error(`accept: ${r.status} ${JSON.stringify(r.json)}`);
}

const tasksPath = (organizationId) => `/api/v1/organizations/${organizationId}/tasks`;

async function createTask(cookie, organizationId, body) {
  const r = await api('POST', tasksPath(organizationId), { cookie, body });
  if (r.status !== 201) throw new Error(`create task: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json;
}

async function allTasks(cookie, organizationId) {
  const items = [];
  let cursor;
  do {
    const q = new URLSearchParams({ limit: '100', ...(cursor && { cursor }) });
    const r = await api('GET', `${tasksPath(organizationId)}?${q}`, { cookie });
    items.push(...r.json.items);
    cursor = r.json.nextCursor;
  } while (cursor);
  return items;
}

async function clearTasks(cookie, organizationId) {
  for (const { id } of await allTasks(cookie, organizationId)) {
    await api('DELETE', `${tasksPath(organizationId)}/${id}`, { cookie });
  }
}

const getTask = (cookie, organizationId, id) =>
  api('GET', `${tasksPath(organizationId)}/${id}`, { cookie });

// ── the accounts every scenario can share ─────────────────────────────────
const RUN = Date.now().toString(36);
const fresh = (who) => `${who}-${RUN}@example.com`;

async function baseState() {
  if (existsSync(STATE)) {
    const state = JSON.parse(readFileSync(STATE, 'utf8'));
    // Sessions last days: log in again only when the API refuses it.
    for (const who of ['A', 'B']) {
      const me = await api('GET', '/api/v1/users/me', { cookie: state[who].cookie });
      if (me.status !== 200) state[who].cookie = await apiLogin(state[who].email);
    }
    writeFileSync(STATE, JSON.stringify(state, null, 2));
    return state;
  }
  // A: only Acme. B: owner of Globex and a member of the Acme of A.
  const A = { email: fresh('ana') };
  await register(A.email, { organizationName: 'Acme' });
  await verify(A.email);
  A.cookie = await apiLogin(A.email);
  A.acme = (await organizationsOf(A.cookie))[0].id;

  const B = { email: fresh('bruno') };
  await register(B.email, { organizationName: 'Globex' });
  await verify(B.email);
  B.cookie = await apiLogin(B.email);
  B.globex = (await organizationsOf(B.cookie))[0].id;
  await acceptInvitation(B.cookie, await invite(A.cookie, A.acme, B.email));

  // C: a member of no organization (joined Acme by an invitation, then left).
  const C = { email: fresh('carla') };
  await register(C.email, { invitationToken: await invite(A.cookie, A.acme, C.email) });
  const cCookie = await apiLogin(C.email);
  const left = await api('DELETE', `/api/v1/organizations/${A.acme}/membership`, { cookie: cCookie });
  if (left.status !== 204) throw new Error(`C leaves: ${left.status}`);

  // D: owner of an Acme of its own, the email not verified.
  const D = { email: fresh('davi') };
  await register(D.email, { organizationName: 'Acme' });

  const state = { A, B, C, D };
  writeFileSync(STATE, JSON.stringify(state, null, 2));
  return state;
}

// ── the browser ───────────────────────────────────────────────────────────
const header = (page) => page.getByRole('banner');
const main = (page) => page.getByRole('main');
const field = (page, label) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });
const visibleText = (page, text) =>
  page.getByText(text, { exact: true }).filter({ visible: true });
const activeOrg = (page) =>
  header(page).getByRole('button', { name: /^Organização ativa: / });
const chooser = (page) => page.getByRole('dialog', { name: 'Escolha a organização' });
const fieldError = (page, label) =>
  page
    .getByRole('group')
    .filter({ has: page.getByLabel(label, { exact: true }), visible: true })
    .locator('[data-slot="field-error"]');
const items = (page) => main(page).getByRole('listitem');

async function uiLogin(page, email, base = WEB) {
  await pace('login');
  if (!page.url().includes('/login')) await page.goto(`${base}/login`);
  await field(page, 'Email').fill(email);
  await field(page, 'Senha').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

async function waitVisible(locator, timeout = 10_000) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

/** Signs in an account of several organizations and picks `name` in the dialog. */
async function loginChoosing(page, email, name) {
  await uiLogin(page, email);
  await waitVisible(chooser(page));
  await chooser(page).getByRole('button', { name, exact: true }).click();
  await waitVisible(header(page).getByRole('button', { name: `Organização ativa: ${name}` }));
}

const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search;
};

// ── the scenarios ─────────────────────────────────────────────────────────
const scenarios = {
  async 'CA-01'(page, { A }) {
    await uiLogin(page, A.email);
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Acme' })),
      'the header has the button "Organização ativa: Acme"');
    check((await activeOrg(page).textContent()).trim() === 'Acme', 'its text is "Acme"');
    await page.waitForTimeout(1000);
    check((await page.getByRole('dialog').count()) === 0, 'no dialog');
  },

  async 'CA-02'(page, { B }) {
    await uiLogin(page, B.email);
    check(await waitVisible(chooser(page)), 'the dialog "Escolha a organização" opens after the login');
    const options = await chooser(page).getByRole('button').allTextContents();
    log('dialog options:', JSON.stringify(options));
    check(options.includes('Acme') && options.includes('Globex') && options.length === 2,
      'with the options "Acme" and "Globex"');
    await chooser(page).getByRole('button', { name: 'Globex', exact: true }).click();
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Globex' })),
      'the header shows "Globex" after the choice');
    check((await page.getByRole('dialog').count()) === 0, 'the dialog closed');
  },

  async 'CA-03'(page, { B }) {
    await uiLogin(page, B.email);
    check(await waitVisible(chooser(page)), 'the dialog is open');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    check(await chooser(page).isVisible(), 'still open after Esc');
    await page.mouse.click(5, 5);
    await page.waitForTimeout(500);
    check(await chooser(page).isVisible(), 'still open after a click outside');
    const buttons = await chooser(page).getByRole('button').allTextContents();
    log('dialog buttons:', JSON.stringify(buttons));
    check(buttons.every((b) => b === 'Acme' || b === 'Globex'), 'no button to close it, only the organizations');
  },

  async 'CA-04'(page, { B }) {
    await loginChoosing(page, B.email, 'Globex');
    check(await activeOrg(page).isVisible(), 'chose "Globex"');
    await header(page).getByRole('button', { name: 'Sair' }).click();
    check(await waitVisible(header(page).getByRole('link', { name: 'Entrar' })), 'signed out');
    await uiLogin(page, B.email);
    check(await waitVisible(chooser(page)), 'the dialog "Escolha a organização" opens on the new login');
  },

  async 'CA-05'(page, { C }) {
    await uiLogin(page, C.email);
    check(await waitVisible(header(page).getByRole('link', { name: 'Tarefas' })), 'signed in (header has "Tarefas")');
    await page.waitForTimeout(1000);
    check((await activeOrg(page).count()) === 0, 'the header shows no organization');
    check((await page.getByRole('dialog').count()) === 0, 'no dialog');
  },

  async 'CA-06'(page, { A, B }) {
    const acmeTask = await createTask(A.cookie, A.acme, { title: `Tarefa da Acme ${RUN}` });
    const globexTask = await createTask(B.cookie, B.globex, { title: `Tarefa da Globex ${RUN}` });
    await loginChoosing(page, B.email, 'Acme');
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(main(page).getByRole('link', { name: acmeTask.title })), 'in /tasks with Acme active, its task listed');
    await header(page).getByRole('button', { name: 'Organização ativa: Acme' }).click();
    const menu = page.getByRole('menu');
    check(await waitVisible(menu), 'a menu opens');
    const radios = menu.getByRole('menuitemradio');
    log('menu items:', JSON.stringify(await radios.allTextContents()));
    check((await menu.getByRole('menuitemradio', { name: 'Acme' }).getAttribute('aria-checked')) === 'true', '"Acme" is checked');
    check((await menu.getByRole('menuitemradio', { name: 'Globex' }).getAttribute('aria-checked')) === 'false', '"Globex" is not');
    await menu.getByRole('menuitemradio', { name: 'Globex' }).click();
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Globex' })), 'the header shows "Globex"');
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Tarefas da Globex' })), 'the list is of Globex');
    check(await waitVisible(main(page).getByRole('link', { name: globexTask.title })), 'with the task of Globex');
    check((await main(page).getByRole('link', { name: acmeTask.title }).count()) === 0, 'and not the one of Acme');
    log('url:', pathOf(page));
  },

  async 'CA-07'(page, { A, B }) {
    const acmeTask = await createTask(A.cookie, A.acme, { title: `Da Acme ${RUN}` });
    const globexTask = await createTask(B.cookie, B.globex, { title: `Da Globex ${RUN}` });
    await loginChoosing(page, B.email, 'Acme');
    await page.goto(`${WEB}/tasks/${acmeTask.id}`);
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: acmeTask.title })), 'in the page of a task of Acme');
    await header(page).getByRole('button', { name: 'Organização ativa: Acme' }).click();
    await page.getByRole('menu').getByRole('menuitemradio', { name: 'Globex' }).click();
    await page.waitForURL(`${WEB}/tasks`);
    check(pathOf(page) === '/tasks', 'the browser goes to /tasks');
    check(await waitVisible(main(page).getByRole('link', { name: globexTask.title })), 'the list shows the tasks of Globex');
    check((await header(page).getByRole('button', { name: 'Organização ativa: Globex' }).count()) === 1, 'the header shows "Globex"');
  },

  async 'CA-08'(page) {
    const E = fresh('eva');
    await register(E, { organizationName: 'Acme' });
    await verify(E);
    await uiLogin(page, E);
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Acme' })), 'Acme active');
    await page.goto(`${WEB}/organizations/new`);
    await field(page, 'Nome').fill('Initech');
    await main(page).getByRole('button', { name: 'Criar organização' }).filter({ visible: true }).click();
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Initech' })), 'the header shows "Initech"');
    check((await page.getByRole('dialog').count()) === 0, 'no dialog');
  },

  async 'CA-09'(page, { B }) {
    const G = fresh('gil');
    await register(G, { organizationName: 'Acme' });
    await verify(G);
    const token = await invite(B.cookie, B.globex, G);
    await uiLogin(page, G);
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Acme' })), 'Acme active, with an invitation to Globex');
    await page.goto(`${WEB}/accept-invitation?token=${encodeURIComponent(token)}`);
    await page.getByRole('button', { name: 'Aceitar convite' }).click();
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Globex' })), 'after accepting, the header shows "Globex"');
    check((await page.getByRole('dialog').count()) === 0, 'no dialog');
  },

  async 'CA-10'(page, { A, B }) {
    const H = fresh('heitor');
    await register(H, { invitationToken: await invite(A.cookie, A.acme, H) });
    const hCookie = await apiLogin(H);
    await acceptInvitation(hCookie, await invite(B.cookie, B.globex, H));
    await loginChoosing(page, H, 'Acme');
    check(await activeOrg(page).isVisible(), 'a member of Acme and Globex, with Acme active');
    await page.goto(`${WEB}/organizations/${A.acme}`);
    const leave = page.getByRole('region', { name: 'Sair da organização' }).filter({ visible: true });
    await leave.getByRole('link', { name: 'Sair da organização' }).click();
    await leave.getByRole('button', { name: 'Sair' }).click();
    check(await waitVisible(main(page).getByRole('status').filter({ hasText: 'Você saiu da Acme' })), 'left Acme');
    check(await waitVisible(header(page).getByRole('button', { name: 'Organização ativa: Globex' })), 'the header shows "Globex"');
    check((await page.getByRole('dialog').count()) === 0, 'no dialog');
  },

  async 'CA-11'(page, { A, B }) {
    const F = fresh('fabio');
    await register(F, { invitationToken: await invite(A.cookie, A.acme, F) });
    const fCookie = await apiLogin(F);
    await acceptInvitation(fCookie, await invite(B.cookie, B.globex, F));
    const created = await api('POST', '/api/v1/organizations', { cookie: fCookie, body: { name: 'Initech' } });
    if (created.status !== 201) throw new Error(`Initech: ${created.status}`);
    const fId = (await api('GET', '/api/v1/users/me', { cookie: fCookie })).json.id;
    await loginChoosing(page, F, 'Acme');
    check(await activeOrg(page).isVisible(), 'a member of Acme, Globex and Initech, with Acme active');
    const removed = await api('DELETE', `/api/v1/organizations/${A.acme}/members/${fId}`, { cookie: A.cookie });
    check(removed.status === 204, 'another account removes it from Acme');
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(chooser(page)), 'opening /tasks opens the dialog "Escolha a organização"');
    const options = await chooser(page).getByRole('button').allTextContents();
    log('dialog options:', JSON.stringify(options));
    check(options.length === 2 && options.includes('Globex') && options.includes('Initech'), 'with "Globex" and "Initech"');
  },

  async 'CA-12'(page, { A }) {
    await uiLogin(page, A.email);
    for (const path of ['/', '/organizations', '/account', '/tasks']) {
      await page.goto(`${WEB}${path}`);
      const link = header(page).getByRole('link', { name: 'Tarefas' });
      check((await link.getAttribute('href')) === '/tasks', `in ${path}, the header links "Tarefas" to /tasks`);
    }
    const links = await header(page).getByRole('navigation', { name: 'Conta' }).getByRole('link').allTextContents();
    log('links of the header:', JSON.stringify(links));
    check(links.indexOf('Tarefas') === links.indexOf('Organizações') + 1, 'beside "Organizações"');
    await header(page).getByRole('button', { name: 'Sair' }).click();
    check(await waitVisible(header(page).getByRole('link', { name: 'Entrar' })), 'signed out');
    check((await header(page).getByRole('link', { name: 'Tarefas' }).count()) === 0, 'no "Tarefas" without a session');
  },

  async 'CA-13'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    const report = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório', status: 'todo', dueAt: '2026-12-24T12:00:00Z' });
    const contract = await createTask(A.cookie, A.acme, { title: 'Revisar contrato', status: 'done' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' })), 'the title is "Tarefas da Acme"');
    const texts = await items(page).allInnerTexts();
    log('items:', JSON.stringify(texts));
    check(texts.length === 2, 'two tasks');
    check(texts[0].includes('Escrever o relatório') && texts[0].includes('A fazer') && texts[0].includes('24/12/2026 09:00'), 'first "Escrever o relatório", "A fazer", "24/12/2026 09:00"');
    check(texts[1].includes('Revisar contrato') && texts[1].includes('Concluída') && !/\d{2}\/\d{2}\/\d{4}/.test(texts[1]), 'then "Revisar contrato", "Concluída", no due date');
    check((await main(page).getByRole('link', { name: 'Escrever o relatório' }).getAttribute('href')) === `/tasks/${report.id}`, 'the title links to /tasks/<id>');
    check((await main(page).getByRole('link', { name: 'Revisar contrato' }).getAttribute('href')) === `/tasks/${contract.id}`, 'the other too');
    check((await main(page).getByRole('link', { name: 'Nova tarefa' }).getAttribute('href')) === '/tasks/new', '"Nova tarefa" links to /tasks/new');
  },

  async 'CA-14'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(visibleText(page, 'Nenhuma tarefa nesta organização.')), 'shows "Nenhuma tarefa nesta organização."');
    check((await main(page).getByRole('link', { name: 'Nova tarefa' }).getAttribute('href')) === '/tasks/new', 'and the link "Nova tarefa"');
  },

  async 'CA-15'(page, { C }) {
    await uiLogin(page, C.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(visibleText(page, 'Você não é membro de nenhuma organização.')), 'shows "Você não é membro de nenhuma organização."');
    check((await main(page).getByRole('link', { name: 'Criar organização' }).getAttribute('href')) === '/organizations/new', 'the link "Criar organização" to /organizations/new');
  },

  async 'CA-16'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await createTask(A.cookie, A.acme, { title: 'A', status: 'todo' });
    await createTask(A.cookie, A.acme, { title: 'B', status: 'doing' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    const filter = (name) => main(page).getByRole('navigation', { name: 'Filtrar por status' }).getByRole('link', { name, exact: true });
    await filter('Em andamento').click();
    await page.waitForURL(`${WEB}/tasks?status=doing`);
    check(pathOf(page) === '/tasks?status=doing', 'the URL has ?status=doing');
    await page.waitForTimeout(500);
    const texts = await items(page).allInnerTexts();
    log('items:', JSON.stringify(texts));
    check(texts.length === 1 && texts[0].startsWith('B'), 'only the task "B"');
    check((await filter('Em andamento').getAttribute('aria-current')) === 'page', '"Em andamento" is the chosen one');
  },

  async 'CA-17'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await createTask(A.cookie, A.acme, { title: 'A', status: 'todo' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks?status=done`);
    check(await waitVisible(visibleText(page, 'Nenhuma tarefa com o status Concluída.')), 'shows "Nenhuma tarefa com o status Concluída."');
  },

  async 'CA-18'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await createTask(A.cookie, A.acme, { title: 'A', status: 'todo' });
    await createTask(A.cookie, A.acme, { title: 'B', status: 'done' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks?status=xyz`);
    await waitVisible(items(page));
    const texts = await items(page).allInnerTexts();
    log('items:', JSON.stringify(texts));
    check(texts.length === 2 && texts[0].startsWith('A') && texts[1].startsWith('B'), 'the tasks "A" and "B"');
    const all = main(page).getByRole('navigation', { name: 'Filtrar por status' }).getByRole('link', { name: 'Todas', exact: true });
    check((await all.getAttribute('aria-current')) === 'page', '"Todas" is the chosen one');
  },

  async 'CA-19'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    const ids = [];
    for (let n = 1; n <= 21; n++) {
      ids.push((await createTask(A.cookie, A.acme, { title: `Tarefa ${String(n).padStart(2, '0')}`, status: 'todo' })).id);
      if (n === 1) await createTask(A.cookie, A.acme, { title: 'Pronta', status: 'done' });
    }
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks?status=todo`);
    await waitVisible(items(page));
    const titles = await items(page).getByRole('link').allTextContents();
    log('first page:', titles.length, titles[0], '…', titles.at(-1));
    check(titles.length === 20 && titles.every((t, i) => t === `Tarefa ${String(i + 1).padStart(2, '0')}`), 'the first 20, in the order of creation');
    const next = main(page).getByRole('link', { name: 'Próxima página' });
    const href = await next.getAttribute('href');
    log('next:', href);
    check(href === `/tasks?status=todo&cursor=${ids[19]}`, '"Próxima página" goes to /tasks?status=todo&cursor=<id of the 20th>');
    await next.click();
    await page.waitForURL(`${WEB}${href}`);
    await page.waitForTimeout(500);
    const second = await items(page).getByRole('link').allTextContents();
    log('second page:', JSON.stringify(second));
    check(second.length === 1 && second[0] === 'Tarefa 21', 'only the 21st');
    check((await next.count()) === 0, 'without "Próxima página"');
  },

  async 'CA-20'(page, { D }) {
    await uiLogin(page, D.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(visibleText(page, 'Confirme seu email para ver as tarefas.')), 'shows "Confirme seu email para ver as tarefas."');
    check((await main(page).getByRole('link', { name: 'Ir para a conta' }).getAttribute('href')) === '/account', 'the link "Ir para a conta"');
  },

  async 'CA-21'(page, { A }) {
    // Signed in through the web on :3000; the web on :3002 shares the cookie
    // (cookies do not tell ports apart) and reaches no API.
    await uiLogin(page, A.email);
    const down = await fetch(`${WEB_API_DOWN.replace('3002', '3002')}/`).then(() => true, () => false);
    check(down, 'the second web (API_URL to a closed port) is up');
    await page.goto(`${WEB_API_DOWN}/tasks`);
    check(await waitVisible(visibleText(page, 'Não foi possível carregar as tarefas. Tente de novo em instantes.')),
      'shows "Não foi possível carregar as tarefas. Tente de novo em instantes."');
  },

  async 'CA-22'(page, { A }) {
    await page.goto(`${WEB}/tasks`);
    await page.waitForURL((url) => url.pathname === '/login');
    log('url:', pathOf(page));
    check(pathOf(page) === '/login?next=%2Ftasks', 'goes to the login with next=/tasks');
    await uiLogin(page, A.email);
    await page.waitForURL(`${WEB}/tasks`);
    check(pathOf(page) === '/tasks', 'after the login, back to /tasks');
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' })), 'the list');
  },

  async 'CA-23'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    await field(page, 'Título').fill('  Escrever o relatório  ');
    await field(page, 'Descrição').fill('Para a diretoria');
    await field(page, 'Status').selectOption({ label: 'Em andamento' });
    await field(page, 'Prazo').fill('2026-12-24T09:00');
    await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(visibleText(page, 'Tarefa Escrever o relatório criada')), 'the alert "Tarefa Escrever o relatório criada"');
    const tasks = await allTasks(A.cookie, A.acme);
    log('API:', JSON.stringify(tasks.map(({ id, title, status, dueAt, description }) => ({ id, title, status, dueAt, description }))));
    check(tasks.length === 1 && tasks[0].title === 'Escrever o relatório' && tasks[0].status === 'doing' && tasks[0].dueAt === '2026-12-24T12:00:00.000Z',
      'the API keeps "Escrever o relatório", doing, 2026-12-24T12:00:00.000Z (web server TZ=Asia/Tokyo)');
    log('url:', pathOf(page));
    check(new URL(page.url()).pathname === `/tasks/${tasks[0].id}`, 'the browser is in /tasks/<id of the new task>');
  },

  async 'CA-24'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    await field(page, 'Título').fill('Ligar para o cliente');
    await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(visibleText(page, 'Tarefa Ligar para o cliente criada')), 'created');
    const tasks = await allTasks(A.cookie, A.acme);
    log('API:', JSON.stringify(tasks.map(({ title, status, dueAt, description }) => ({ title, status, dueAt, description }))));
    check(tasks.length === 1 && tasks[0].status === 'todo' && tasks[0].description === null && tasks[0].dueAt === null,
      'the API keeps it as todo, with no description and no due date');
  },

  async 'CA-25'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    await field(page, 'Título').fill('   ');
    await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(fieldError(page, 'Título')), 'the field shows an error');
    check((await fieldError(page, 'Título').textContent()) === 'Informe o título da tarefa', 'the field Título shows "Informe o título da tarefa"');
    check((await allTasks(A.cookie, A.acme)).length === 0, 'the API created nothing');
  },

  async 'CA-26'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await createTask(A.cookie, A.acme, { title: 'Escrever o relatório' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    await field(page, 'Título').fill('Escrever o relatório');
    await field(page, 'Descrição').fill('Para a diretoria');
    await field(page, 'Status').selectOption({ label: 'Concluída' });
    await field(page, 'Prazo').fill('2026-12-24T09:00');
    await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(fieldError(page, 'Título')), 'the field shows an error');
    check((await fieldError(page, 'Título').textContent()) === 'Já existe uma tarefa com este título na organização', '"Já existe uma tarefa com este título na organização"');
    check((await field(page, 'Descrição').inputValue()) === 'Para a diretoria', 'the description stays');
    check((await field(page, 'Status').inputValue()) === 'done', 'the status stays');
    check((await field(page, 'Prazo').inputValue()) === '2026-12-24T09:00', 'the due date stays');
    check((await allTasks(A.cookie, A.acme)).length === 1, 'the API kept one task');
  },

  async 'CA-27'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    const task = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório', description: 'Para a diretoria', status: 'doing', dueAt: '2026-12-24T12:00:00Z' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${task.id}`);
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Escrever o relatório' })), 'the title of the page is "Escrever o relatório"');
    check((await field(page, 'Título').inputValue()) === 'Escrever o relatório', 'the form has the title');
    check((await field(page, 'Descrição').inputValue()) === 'Para a diretoria', 'the description');
    check((await field(page, 'Status').locator('option:checked').textContent()) === 'Em andamento', 'the status "Em andamento"');
    check((await field(page, 'Prazo').inputValue()) === '2026-12-24T09:00', 'the due date 24/12/2026 09:00');
    // The real API sets createdAt: the expected text is its instant in Brasília.
    const expected = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(new Date(task.createdAt)).replace(', ', ' ');
    log('createdAt:', task.createdAt, '→', expected);
    check(await waitVisible(visibleText(page, `Criada em ${expected}`)), `shows "Criada em ${expected}"`);
    check((await main(page).getByRole('link', { name: 'Voltar às tarefas' }).getAttribute('href')) === '/tasks', 'the link "Voltar às tarefas" to /tasks');
  },

  async 'CA-28'(page, { A, B }) {
    const globexTask = await createTask(B.cookie, B.globex, { title: `Segredo da Globex ${RUN}` });
    await loginChoosing(page, B.email, 'Acme');
    await page.goto(`${WEB}/tasks/${globexTask.id}`);
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Tarefa não encontrada' })), 'shows "Tarefa não encontrada"');
    check((await main(page).getByRole('link', { name: 'Ver as tarefas' }).getAttribute('href')) === '/tasks', 'the link "Ver as tarefas" to /tasks');
    check(!(await main(page).innerText()).includes('Segredo da Globex'), 'nothing of the task');
  },

  async 'CA-29'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    const task = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório', status: 'todo' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${task.id}`);
    await waitVisible(field(page, 'Título'));
    await field(page, 'Título').fill('Escrever o relatório anual');
    await field(page, 'Status').selectOption({ label: 'Concluída' });
    await page.getByRole('button', { name: 'Salvar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(visibleText(page, 'Tarefa salva')), 'the alert "Tarefa salva"');
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Escrever o relatório anual' })), 'the title of the page is the new one');
    const saved = (await getTask(A.cookie, A.acme, task.id)).json;
    log('API:', JSON.stringify({ title: saved.title, status: saved.status }));
    check(saved.title === 'Escrever o relatório anual' && saved.status === 'done', 'the API keeps the new title and done');
  },

  async 'CA-30'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    await createTask(A.cookie, A.acme, { title: 'A' });
    const b = await createTask(A.cookie, A.acme, { title: 'B' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${b.id}`);
    await waitVisible(field(page, 'Título'));
    await field(page, 'Título').fill('A');
    await page.getByRole('button', { name: 'Salvar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(fieldError(page, 'Título')), 'the field shows an error');
    check((await fieldError(page, 'Título').textContent()) === 'Já existe uma tarefa com este título na organização', '"Já existe uma tarefa com este título na organização"');
    check((await getTask(A.cookie, A.acme, b.id)).json.title === 'B', 'the task "B" keeps the title "B"');
  },

  async 'CA-31'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    const task = await createTask(A.cookie, A.acme, { title: 'A', description: 'X', dueAt: '2026-12-24T12:00:00Z' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${task.id}`);
    await waitVisible(field(page, 'Título'));
    await field(page, 'Descrição').fill('');
    await field(page, 'Prazo').fill('');
    await page.getByRole('button', { name: 'Salvar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(fieldError(page, 'Descrição')), 'the description shows an error');
    check((await fieldError(page, 'Descrição').textContent()) === 'A descrição gravada não pode ser apagada', '"A descrição gravada não pode ser apagada"');
    check((await fieldError(page, 'Prazo').textContent()) === 'O prazo gravado não pode ser apagado', '"O prazo gravado não pode ser apagado"');
    const now = (await getTask(A.cookie, A.acme, task.id)).json;
    check(now.updatedAt === task.updatedAt && now.description === 'X' && now.dueAt === task.dueAt, 'the API changed nothing (updatedAt the same)');
  },

  async 'CA-32'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    const task = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${task.id}`);
    const section = page.getByRole('region', { name: 'Excluir tarefa' }).filter({ visible: true });
    await section.getByRole('link', { name: 'Excluir tarefa' }).click();
    check(await waitVisible(visibleText(page, 'Excluir a tarefa Escrever o relatório?')), 'asks "Excluir a tarefa Escrever o relatório?"');
    check(await section.getByRole('button', { name: 'Excluir' }).isVisible(), 'with the button "Excluir"');
    check(await section.getByRole('link', { name: 'Voltar' }).isVisible(), 'and "Voltar"');
    await section.getByRole('button', { name: 'Excluir' }).click();
    check(await waitVisible(main(page).getByRole('status').filter({ hasText: 'Tarefa Escrever o relatório excluída' })), 'the alert "Tarefa Escrever o relatório excluída"');
    check(new URL(page.url()).pathname === '/tasks', 'in /tasks');
    check((await getTask(A.cookie, A.acme, task.id)).status === 404, 'the API deleted it');
  },

  async 'CA-33'(page, { A }) {
    await clearTasks(A.cookie, A.acme);
    const task = await createTask(A.cookie, A.acme, { title: 'A' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${task.id}?delete=1`);
    const section = page.getByRole('region', { name: 'Excluir tarefa' }).filter({ visible: true });
    check(await waitVisible(section.getByRole('button', { name: 'Excluir' })), 'the confirmation is open');
    const gone = await api('DELETE', `${tasksPath(A.acme)}/${task.id}`, { cookie: A.cookie });
    check(gone.status === 204, 'another tab deleted it');
    await section.getByRole('button', { name: 'Excluir' }).click();
    check(await waitVisible(main(page).getByRole('alert').filter({ hasText: 'A tarefa não existe mais.' })), 'the alert "A tarefa não existe mais."');
    check(new URL(page.url()).pathname === '/tasks', 'in /tasks');
  },

  async 'CA-34'(page, { A }) {
    const task = await createTask(A.cookie, A.acme, { title: `Sem JS ${RUN}` });
    await uiLogin(page, A.email);
    for (const path of ['/tasks', `/tasks/${task.id}`]) {
      await page.goto(`${WEB}${path}`);
      check(await waitVisible(visibleText(page, 'Para ver e gerir as tarefas, ligue o JavaScript do navegador.')),
        `in ${path}: "Para ver e gerir as tarefas, ligue o JavaScript do navegador."`);
    }
  },
};

const run = scenarios[scenario];
if (!run) {
  console.error(`Unknown scenario: ${scenario}`);
  process.exit(2);
}
log(`${scenario} against the real API (${API}) and the built web (${WEB})`);
const state = await baseState();
const browser = await chromium.launch();
const context = await browser.newContext({ javaScriptEnabled: scenario !== 'CA-34' });
const page = await context.newPage();
page.setDefaultTimeout(15_000);
try {
  await run(page, state);
  log('OK');
} catch (error) {
  log(`FAILED: ${error.message}`);
  await page.screenshot({ path: join(HERE, `${scenario}-failure.png`), fullPage: true }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
