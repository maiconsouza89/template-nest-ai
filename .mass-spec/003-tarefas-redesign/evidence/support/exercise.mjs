// Exercises one scenario of the spec 003-tarefas-redesign against the REAL
// stack: the NestJS API (PostgreSQL, Mailpit) on :4000 and the production
// build of the web on :3000.
// Usage: node exercise.mjs CA-NN
// The accounts it needs are created through the API once and kept in
// state.json beside this file: A (owner of Acme), B (a member of Acme, by an
// invitation) and E (owner of another organization, not a member of Acme).
// Each scenario empties the tasks of Acme first. Exits 0 only when every
// check of the scenario holds.
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = '/home/ubuntu/projects/pessoal/template-nest-ai';
const require = createRequire(join(REPO, 'apps/web/package.json'));
const { chromium } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const API = 'http://localhost:4000';
const WEB = 'http://localhost:3000';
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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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

// ── the API ───────────────────────────────────────────────────────────────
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
  const sid = r.headers
    .getSetCookie()
    .find((c) => c.startsWith('__Host-sid='));
  return sid.split(';')[0];
}

async function me(cookie) {
  return (await api('GET', '/api/v1/users/me', { cookie })).json;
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

const tasksPath = (organizationId) =>
  `/api/v1/organizations/${organizationId}/tasks`;

async function createTask(cookie, organizationId, body) {
  const r = await api('POST', tasksPath(organizationId), { cookie, body });
  if (r.status !== 201)
    throw new Error(`create task: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json;
}

async function allTasks(cookie, organizationId) {
  const items = [];
  let cursor;
  do {
    const q = new URLSearchParams({ limit: '100', ...(cursor && { cursor }) });
    const r = await api('GET', `${tasksPath(organizationId)}?${q}`, { cookie });
    if (r.status !== 200) throw new Error(`list: ${r.status}`);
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

const RUN = Date.now().toString(36);
const fresh = (who) => `${who}-${RUN}@example.com`;
const person = (who) => ({ id: who.id, email: who.email });

async function baseState() {
  if (existsSync(STATE)) {
    const state = JSON.parse(readFileSync(STATE, 'utf8'));
    for (const who of ['A', 'B', 'E']) {
      if ((await api('GET', '/api/v1/users/me', { cookie: state[who].cookie })).status !== 200)
        state[who].cookie = await apiLogin(state[who].email);
    }
    writeFileSync(STATE, JSON.stringify(state, null, 2));
    return state;
  }
  // A ("ana"): owner of Acme, verified.
  const A = { email: fresh('ana') };
  await register(A.email, { organizationName: 'Acme' });
  await verify(A.email);
  A.cookie = await apiLogin(A.email);
  A.id = (await me(A.cookie)).id;
  A.acme = (await api('GET', '/api/v1/organizations?limit=100', { cookie: A.cookie })).json.items[0].id;
  // B ("bia"): a member of Acme, by an invitation.
  const B = { email: fresh('bia') };
  await register(B.email, { invitationToken: await invite(A.cookie, A.acme, B.email) });
  B.cookie = await apiLogin(B.email);
  B.id = (await me(B.cookie)).id;
  // E ("eva"): owner of another organization, not a member of Acme.
  const E = { email: fresh('eva') };
  await register(E.email, { organizationName: 'Outra' });
  await verify(E.email);
  E.cookie = await apiLogin(E.email);
  E.id = (await me(E.cookie)).id;
  const state = { A, B, E };
  writeFileSync(STATE, JSON.stringify(state, null, 2));
  return state;
}

// ── the browser ───────────────────────────────────────────────────────────
const main = (page) => page.getByRole('main');
const field = (page, label) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });
const visibleText = (page, text) =>
  page.getByText(text, { exact: true }).filter({ visible: true });
const rows = (page) => main(page).locator('tbody tr');
const titles = (page) => rows(page).getByRole('link');
const tabs = (page) => main(page).getByRole('tab');
const search = (page) =>
  main(page).getByRole('searchbox', { name: 'Buscar tarefas' });
const summary = (page, term) =>
  main(page).locator('dt', { hasText: term }).locator('+ dd');
const chosen = (page, label) =>
  field(page, label).locator('[data-slot="select-value"]');

async function uiLogin(page, email) {
  await pace('login');
  await page.goto(`${WEB}/login`);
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

/** Clicks `trigger` until `target` shows: before hydration a click does nothing. */
async function clickUntil(trigger, target) {
  for (let i = 0; i < 20; i++) {
    await trigger.click();
    if (await waitVisible(target, 1_000)) return;
  }
  throw new CheckFailed('the click never opened its target');
}

async function chooseOption(page, label, name) {
  await clickUntil(field(page, label), page.getByRole('listbox'));
  await page.getByRole('option', { name, exact: true }).click();
  await page.waitForTimeout(200);
}

async function chooseDay(page, day) {
  await clickUntil(field(page, 'Prazo'), page.getByRole('grid'));
  await page
    .getByRole('grid')
    .getByRole('button', { name: new RegExp(`\\b${day} de dezembro de 2026`) })
    .click();
}

async function openDeleteDialog(page, title) {
  const dialog = page.getByRole('alertdialog', { name: `Excluir a tarefa ${title}?` });
  await clickUntil(main(page).getByRole('button', { name: 'Excluir', exact: true }), dialog);
  return dialog;
}

async function violations(page) {
  await page.waitForTimeout(500);
  return (await new AxeBuilder({ page }).analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

/** Waits for the list itself, not the Skeleton (which also has rows and tabs). */
async function waitList(page) {
  check(await waitVisible(titles(page), 15_000), 'the list of the tasks is in the page');
  await page.waitForLoadState('networkidle');
}

const pathOf = (page) => {
  const url = new URL(page.url());
  return url.pathname + url.search;
};

/** Yesterday at 23:59 in Brasília, relative to the real clock of the server. */
function yesterdayInBrasilia() {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const d = new Date(`${today}T23:59:00-03:00`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString();
}

// ── the scenarios ─────────────────────────────────────────────────────────
const apiScenarios = {
  async 'CA-01'({ A, B }) {
    const r = await api('POST', tasksPath(A.acme), {
      cookie: A.cookie,
      body: { title: 'Escrever o relatório', assigneeId: B.id },
    });
    log('response:', r.status, JSON.stringify(r.json));
    check(r.status === 201, 'the API answers 201');
    check(same(r.json.author, person(A)), `"author" is { id of ana, "${A.email}" }`);
    check(same(r.json.assignee, person(B)), `"assignee" is { id of bia, "${B.email}" }`);
    check(!('createdBy' in r.json), 'the response has no "createdBy"');
  },

  async 'CA-02'({ A, B, E }) {
    const task = await createTask(A.cookie, A.acme, { title: 'Existente', assigneeId: B.id });
    const before = await allTasks(A.cookie, A.acme);
    const created = await api('POST', tasksPath(A.acme), {
      cookie: A.cookie,
      body: { title: 'Escrever o relatório', assigneeId: E.id },
    });
    log('POST:', created.status, created.headers.get('content-type'), JSON.stringify(created.json));
    check(created.status === 422 && created.json.type === '/problems/assignee_not_member',
      'creating with eva, not a member, answers 422 "assignee_not_member"');
    const changed = await api('PATCH', `${tasksPath(A.acme)}/${task.id}`, {
      cookie: A.cookie,
      body: { assigneeId: E.id, title: 'Mudado' },
    });
    log('PATCH:', changed.status, JSON.stringify(changed.json));
    check(changed.status === 422 && changed.json.type === '/problems/assignee_not_member',
      'changing to eva answers 422 "assignee_not_member"');
    const after = await allTasks(A.cookie, A.acme);
    check(same(before, after), 'nothing is written: the tasks of Acme are the same as before');
    check(after.length === 1 && after[0].title === 'Existente' && same(after[0].assignee, person(B)),
      'the task changed keeps its title and its assignee');
  },

  async 'CA-03'({ A, B }) {
    const task = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório', assigneeId: B.id });
    check(same(task.assignee, person(B)), 'the task has bia as its assignee');
    const r = await api('PATCH', `${tasksPath(A.acme)}/${task.id}`, {
      cookie: B.cookie,
      body: { assigneeId: null },
    });
    log('PATCH:', r.status, JSON.stringify(r.json));
    check(r.status === 200, 'a member changing it with "assigneeId": null gets 200');
    check(r.json.assignee === null, '"assignee": null');
  },

  async 'CA-04'({ A }) {
    // A fresh "bia" for this run, since she leaves Acme.
    const L = { email: fresh('bia-sai') };
    await register(L.email, { invitationToken: await invite(A.cookie, A.acme, L.email) });
    L.cookie = await apiLogin(L.email);
    L.id = (await me(L.cookie)).id;
    const own = await createTask(L.cookie, A.acme, { title: 'Criada por ela', assigneeId: L.id });
    const other = await createTask(A.cookie, A.acme, { title: 'Criada pela ana', assigneeId: L.id });
    check(same(own.assignee, person(L)) && same(other.assignee, person(L)), 'she is the assignee of both tasks');
    const left = await api('DELETE', `/api/v1/organizations/${A.acme}/membership`, { cookie: L.cookie });
    check(left.status === 204, 'she leaves Acme (204)');
    const ownNow = (await getTask(A.cookie, A.acme, own.id)).json;
    const otherNow = (await getTask(A.cookie, A.acme, other.id)).json;
    log('own:', JSON.stringify(ownNow));
    log('other:', JSON.stringify(otherNow));
    check(ownNow.assignee === null && otherNow.assignee === null, 'both tasks come with "assignee": null');
    check(same(ownNow.author, person(L)), 'the one she created keeps "author" { id of hers, her email }');
  },

  async 'CA-05'({ A, B }) {
    for (const title of ['Escrever o Relatório', 'Revisar relatório', 'Pagar contas'])
      await createTask(A.cookie, A.acme, { title });
    const r = await api('GET', `${tasksPath(A.acme)}?q=relat`, { cookie: B.cookie });
    const found = r.json.items.map((t) => t.title);
    log('?q=relat:', r.status, JSON.stringify(found));
    check(r.status === 200, '200');
    check(found.length === 2 && found.includes('Escrever o Relatório') && found.includes('Revisar relatório'),
      'brings "Escrever o Relatório" and "Revisar relatório"');
    check(!found.includes('Pagar contas'), 'not "Pagar contas"');
  },

  async 'CA-06'({ A, B }) {
    for (const [title, dueAt] of [
      ['Sem prazo 1', undefined],
      ['Prazo 10/01 A', '2027-01-11T02:59:00.000Z'],
      ['Prazo 05/01', '2027-01-06T02:59:00.000Z'],
      ['Sem prazo 2', undefined],
      ['Prazo 10/01 B', '2027-01-11T02:59:00.000Z'],
    ])
      await createTask(A.cookie, A.acme, { title, dueAt });
    const pages = [];
    let cursor;
    do {
      const q = new URLSearchParams({ sort: 'due', limit: '2', ...(cursor && { cursor }) });
      const r = await api('GET', `${tasksPath(A.acme)}?${q}`, { cookie: B.cookie });
      if (r.status !== 200) throw new CheckFailed(`page: ${r.status} ${JSON.stringify(r.json)}`);
      pages.push(r.json.items.map((t) => t.title));
      cursor = r.json.nextCursor;
    } while (cursor);
    log('pages:', JSON.stringify(pages));
    const all = pages.flat();
    check(pages.every((p) => p.length <= 2), 'pages of at most 2');
    check(all[0] === 'Prazo 05/01', 'first the one of 05/01');
    check(new Set(all.slice(1, 3)).size === 2 && all.slice(1, 3).every((t) => t.startsWith('Prazo 10/01')),
      'then the two of 10/01');
    check(new Set(all.slice(3)).size === 2 && all.slice(3).every((t) => t.startsWith('Sem prazo')),
      'then the two with no due date');
    check(all.length === 5 && new Set(all).size === 5, 'no task twice, none missing');
  },

  async 'CA-07'({ A, B }) {
    await createTask(A.cookie, A.acme, { title: 'Relatório A', status: 'todo' });
    await createTask(A.cookie, A.acme, { title: 'Relatório B', status: 'done' });
    await createTask(A.cookie, A.acme, { title: 'Contas', status: 'todo' });
    const r = await api('GET', `${tasksPath(A.acme)}/counts?q=relat`, { cookie: B.cookie });
    log('counts:', r.status, JSON.stringify(r.json));
    check(r.status === 200 && same(r.json, { all: 2, todo: 1, doing: 0, done: 1 }),
      '200 with { "all": 2, "todo": 1, "doing": 0, "done": 1 }');
  },
};

const webScenarios = {
  async 'CA-08'(page, { A, B }) {
    const t = await createTask(A.cookie, A.acme, {
      title: 'Escrever o relatório', status: 'todo', assigneeId: B.id, dueAt: '2026-12-25T02:59:00.000Z',
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    const headers = await main(page).getByRole('table').getByRole('columnheader').allTextContents();
    log('headers:', JSON.stringify(headers));
    check(same(headers, ['Título', 'Status', 'Responsável', 'Prazo', 'Autor']), 'the columns Título, Status, Responsável, Prazo, Autor');
    const cells = rows(page).nth(0).getByRole('cell');
    const texts = await cells.allInnerTexts();
    log('row:', JSON.stringify(texts));
    check((await cells.nth(0).getByRole('link', { name: 'Escrever o relatório' }).getAttribute('href')) === `/tasks/${t.id}`,
      'the link "Escrever o relatório"');
    check(texts[1].trim() === 'A fazer', 'the status "A fazer"');
    check((await cells.nth(2).locator('[data-slot=avatar]').innerText()).trim() === 'B' && texts[2].includes(B.email),
      `the avatar "B" with "${B.email}"`);
    check(texts[3].trim() === '24/12/2026', '"24/12/2026"');
    check(texts[4].includes(A.email), `"${A.email}"`);
  },

  async 'CA-09'(page, { A }) {
    for (const [title, status] of [['T1', 'todo'], ['T2', 'todo'], ['D1', 'doing'], ['F1', 'done']])
      await createTask(A.cookie, A.acme, { title, status });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    const t = (await tabs(page).allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    log('tabs:', JSON.stringify(t));
    check(same(t, ['Todas 4', 'A fazer 2', 'Em andamento 1', 'Concluída 1']), 'the tabs "Todas 4", "A fazer 2", "Em andamento 1", "Concluída 1"');
    await main(page).getByRole('tab', { name: /^A fazer/ }).click();
    await page.waitForURL(/status=todo/);
    await page.waitForTimeout(500);
    const shown = await titles(page).allTextContents();
    log('rows:', JSON.stringify(shown), 'url:', pathOf(page));
    check(shown.length === 2 && shown.every((s) => s.startsWith('T')), 'only the 2 tasks A fazer');
    check(new URL(page.url()).searchParams.get('status') === 'todo', 'the URL has "status=todo"');
  },

  async 'CA-10'(page, { A }) {
    for (const [title, status] of [['Escrever o relatório', 'todo'], ['Revisar relatório', 'done'], ['Pagar contas', 'todo']])
      await createTask(A.cookie, A.acme, { title, status });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    await search(page).fill('relat');
    await search(page).press('Enter');
    await page.waitForURL(/q=relat/);
    await page.waitForTimeout(500);
    const shown = await titles(page).allTextContents();
    log('rows:', JSON.stringify(shown), 'url:', pathOf(page));
    check(shown.length === 2 && shown.includes('Escrever o relatório') && shown.includes('Revisar relatório'),
      'only "Escrever o relatório" and "Revisar relatório"');
    check(new URL(page.url()).searchParams.get('q') === 'relat', 'the URL has "q=relat"');
    const t = (await tabs(page).allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
    log('tabs:', JSON.stringify(t));
    check(same(t, ['Todas 2', 'A fazer 1', 'Em andamento 0', 'Concluída 1']), 'the tabs "Todas 2", "A fazer 1", "Em andamento 0", "Concluída 1"');
  },

  async 'CA-11'(page, { A }) {
    await createTask(A.cookie, A.acme, { title: 'Pagar contas' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    await search(page).fill('relatório');
    await search(page).press('Enter');
    check(await waitVisible(visibleText(page, 'Nenhuma tarefa encontrada')), '"Nenhuma tarefa encontrada"');
    const clear = main(page).getByRole('link', { name: 'Limpar busca' });
    check(await waitVisible(clear), 'the button "Limpar busca"');
    await clear.click();
    await page.waitForURL((url) => url.pathname === '/tasks' && url.search === '');
    await waitList(page);
    const shown = await titles(page).allTextContents();
    log('after clearing:', pathOf(page), JSON.stringify(shown));
    check(pathOf(page) === '/tasks' && same(shown, ['Pagar contas']), '"Limpar busca" leads to "/tasks" with the whole list');
  },

  async 'CA-12'(page, { A }) {
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    check(await waitVisible(visibleText(page, 'Nenhuma tarefa ainda')), '"Nenhuma tarefa ainda"');
    const link = main(page).getByRole('link', { name: 'Nova tarefa' });
    check((await link.count()) >= 1, 'the button "Nova tarefa"');
    check((await main(page).getByRole('table').count()) === 0, 'no table');
    await link.first().click();
    await page.waitForURL(/\/tasks\/new$/);
    check(pathOf(page) === '/tasks/new', 'it leads to "/tasks/new"');
  },

  async 'CA-13'(page, { A }) {
    const sortBy = async (name) => {
      const button = main(page).getByRole('button', { name: /^Ordenação: / });
      await clickUntil(button, page.getByRole('menu'));
      await page.getByRole('menuitemradio', { name }).click();
    };
    // As the scenario: created in this order.
    await createTask(A.cookie, A.acme, { title: 'Sem prazo' });
    await createTask(A.cookie, A.acme, { title: 'Prazo em 10/01', dueAt: '2027-01-11T02:59:00.000Z' });
    await createTask(A.cookie, A.acme, { title: 'Prazo em 05/01', dueAt: '2027-01-06T02:59:00.000Z' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    await sortBy('Prazo mais próximo');
    await page.waitForURL(/sort=due/);
    await page.waitForTimeout(500);
    let shown = await titles(page).allTextContents();
    log('sort=due:', JSON.stringify(shown), pathOf(page));
    check(same(shown, ['Prazo em 05/01', 'Prazo em 10/01', 'Sem prazo']), '"Prazo em 05/01", "Prazo em 10/01", "Sem prazo", in this order');
    check(new URL(page.url()).searchParams.get('sort') === 'due', 'the URL has "sort=due"');
    // Beyond the scenario: an order of creation where the newest first differs.
    await clearTasks(A.cookie, A.acme);
    await createTask(A.cookie, A.acme, { title: 'Prazo em 05/01', dueAt: '2027-01-06T02:59:00.000Z' });
    await createTask(A.cookie, A.acme, { title: 'Sem prazo' });
    await createTask(A.cookie, A.acme, { title: 'Prazo em 10/01', dueAt: '2027-01-11T02:59:00.000Z' });
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    shown = await titles(page).allTextContents();
    log('default order, other creation order:', JSON.stringify(shown));
    check(same(shown, ['Prazo em 10/01', 'Sem prazo', 'Prazo em 05/01']), 'the default order is the newest first');
    await sortBy('Prazo mais próximo');
    await page.waitForURL(/sort=due/);
    await page.waitForTimeout(500);
    shown = await titles(page).allTextContents();
    log('sort=due, other creation order:', JSON.stringify(shown));
    check(same(shown, ['Prazo em 05/01', 'Prazo em 10/01', 'Sem prazo']), '"Prazo mais próximo" orders by the due date, not by the creation');
  },

  async 'CA-14'(page, { A }) {
    for (let n = 1; n <= 25; n++)
      await createTask(A.cookie, A.acme, { title: `Tarefa ${String(n).padStart(2, '0')}` });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    check((await rows(page).count()) === 20, '20 tasks first');
    const more = main(page).getByRole('button', { name: 'Carregar mais' });
    await more.click();
    for (let i = 0; i < 50 && (await rows(page).count()) < 25; i++) await page.waitForTimeout(200);
    const shown = await titles(page).allTextContents();
    log('after "Carregar mais":', shown.length, JSON.stringify(shown));
    check(shown.length === 25 && new Set(shown).size === 25, 'the 25 tasks, none repeated');
    check((await more.count()) === 0, '"Carregar mais" is gone');
    log('url:', page.url());
    check(!page.url().includes('cursor'), 'the URL has no "cursor"');
  },

  async 'CA-15'(page, { A }) {
    const dueAt = yesterdayInBrasilia();
    log('due date (yesterday 23:59 in Brasília):', dueAt);
    await createTask(A.cookie, A.acme, { title: 'Atrasada', status: 'todo', dueAt });
    await createTask(A.cookie, A.acme, { title: 'Feita', status: 'done', dueAt });
    await page.setViewportSize({ width: 1440, height: 900 });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks`);
    await waitList(page);
    const row = (title) => rows(page).filter({ has: page.getByRole('link', { name: title }) });
    const late = (await row('Atrasada').getByRole('cell').nth(3).innerText()).trim();
    const done = (await row('Feita').getByRole('cell').nth(3).innerText()).trim();
    log('Atrasada:', JSON.stringify(late), 'Feita:', JSON.stringify(done));
    check(/^\d{2}\/\d{2}\/\d{4}\s+Vencido$/.test(late), 'the row of "Atrasada" shows "Vencido" next to the due date');
    check(!(await row('Feita').innerText()).includes('Vencido'), 'the row of "Feita" does not show "Vencido"');
  },

  async 'CA-16'(page, { A, B }) {
    await createTask(A.cookie, A.acme, { title: 'Escrever o relatório', assigneeId: B.id, dueAt: '2027-12-25T02:59:00.000Z' });
    await uiLogin(page, A.email);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${WEB}/tasks`);
    const item = main(page).getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Escrever o relatório' }) });
    check(await waitVisible(item), 'the task in an item');
    check((await main(page).getByRole('table').filter({ visible: true }).count()) === 0, 'no table in sight');
    check((await main(page).getByRole('table').count()) === 0, 'no table in the page');
    const text = await item.innerText();
    log('item:', JSON.stringify(text));
    check(text.includes('Escrever o relatório') && text.includes('A fazer') && text.includes(B.email) && text.includes('24/12/2027'),
      `the item has the link, the status, "${B.email}" and the due date`);
  },

  async 'CA-17'(page, { A, B }) {
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    await field(page, 'Título').fill('Escrever o relatório');
    await chooseOption(page, 'Responsável', B.email);
    await chooseDay(page, 24);
    await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(visibleText(page, 'Tarefa Escrever o relatório criada')), 'the notice "Tarefa Escrever o relatório criada"');
    const tasks = await allTasks(A.cookie, A.acme);
    log('stored:', JSON.stringify(tasks));
    check(tasks.length === 1 && same(tasks[0].assignee, person(B)), 'the API got the "assigneeId" of bia');
    check(tasks[0].dueAt === '2026-12-25T02:59:00.000Z', 'and "dueAt" "2026-12-25T02:59:00.000Z"');
    log('url:', pathOf(page));
    check(new URL(page.url()).pathname === `/tasks/${tasks[0].id}`, 'the browser is in the page of the task');
  },

  async 'CA-18'(page, { A }) {
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    await field(page, 'Título').fill('Com hora');
    await chooseDay(page, 24);
    await field(page, 'Hora').fill('09:00');
    await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).click();
    check(await waitVisible(visibleText(page, 'Tarefa Com hora criada')), 'created');
    const tasks = await allTasks(A.cookie, A.acme);
    log('stored:', JSON.stringify(tasks.map((t) => t.dueAt)));
    check(tasks.length === 1 && tasks[0].dueAt === '2026-12-24T12:00:00.000Z', 'the API got "dueAt" "2026-12-24T12:00:00.000Z"');
  },

  async 'CA-19'(page, { A, B }) {
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    await waitVisible(field(page, 'Responsável'));
    const before = (await chosen(page, 'Responsável').innerText()).trim();
    await clickUntil(field(page, 'Responsável'), page.getByRole('listbox'));
    const options = (await page.getByRole('option').allInnerTexts()).map((s) => s.trim());
    log('chosen:', before, 'options:', JSON.stringify(options));
    check(same(options, ['Sem responsável', A.email, B.email]), `the options are "Sem responsável", "${A.email}" and "${B.email}"`);
    check(before === 'Sem responsável' &&
      (await page.getByRole('option', { name: 'Sem responsável', exact: true }).getAttribute('aria-selected')) === 'true',
      '"Sem responsável" is chosen');
  },

  async 'CA-20'(page, { A }) {
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/new`);
    check(await waitVisible(visibleText(page, 'Para criar uma tarefa, ligue o JavaScript do navegador.')),
      'without JavaScript: "Para criar uma tarefa, ligue o JavaScript do navegador."');
    check((await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).count()) === 0, 'no form to send');
  },

  async 'CA-21'(page, { A, B }) {
    const t = await createTask(A.cookie, A.acme, {
      title: 'Escrever o relatório', status: 'doing', assigneeId: B.id,
      dueAt: '2026-12-24T12:00:00.000Z', description: 'Até sexta',
    });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${t.id}`);
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Escrever o relatório' })), 'the title');
    const read = {};
    for (const term of ['Status', 'Responsável', 'Prazo', 'Descrição', 'Autor', 'Criada em'])
      read[term] = (await summary(page, term).innerText()).trim();
    log('summary:', JSON.stringify(read));
    check(read.Status === 'Em andamento', '"Em andamento"');
    check(read['Responsável'].includes(B.email), `"${B.email}"`);
    check(read.Prazo.startsWith('24/12/2026 09:00'), '"24/12/2026 09:00"');
    check(read['Descrição'] === 'Até sexta', '"Até sexta"');
    check(read.Autor.includes(A.email), `"${A.email}"`);
    check((await main(page).getByRole('textbox').count()) === 0 && (await main(page).getByRole('combobox').count()) === 0,
      'no field of a form');
    check(await main(page).getByRole('link', { name: 'Editar', exact: true }).isVisible(), 'the button "Editar"');
    check(await main(page).getByRole('button', { name: 'Excluir', exact: true }).isVisible(), 'the button "Excluir"');
  },

  async 'CA-22'(page, { A, B }) {
    const t = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório', status: 'todo' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${t.id}`);
    await main(page).getByRole('link', { name: 'Editar', exact: true }).click();
    await page.waitForURL(/edit=1/);
    await chooseOption(page, 'Status', 'Concluída');
    await chooseOption(page, 'Responsável', B.email);
    await main(page).getByRole('button', { name: 'Salvar', exact: true }).click();
    await page.waitForURL((url) => !url.search.includes('edit=1'));
    check(await waitVisible(main(page).getByRole('status').filter({ hasText: 'Tarefa salva' })), 'the notice "Tarefa salva"');
    log('url:', pathOf(page));
    check(new URL(page.url()).pathname === `/tasks/${t.id}`, 'the browser is in "/tasks/<id>"');
    check((await main(page).getByRole('combobox').count()) === 0 && (await main(page).getByRole('textbox').count()) === 0, 'to read');
    const status = (await summary(page, 'Status').innerText()).trim();
    const assignee = (await summary(page, 'Responsável').innerText()).trim();
    log('Status:', status, 'Responsável:', assignee);
    check(status === 'Concluída' && assignee.includes(B.email), `the page shows "Concluída" and "${B.email}"`);
    const stored = (await getTask(A.cookie, A.acme, t.id)).json;
    check(stored.status === 'done' && same(stored.assignee, person(B)), 'the API keeps the change');
  },

  async 'CA-23'(page, { A }) {
    const t = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${t.id}?edit=1`);
    await field(page, 'Título').fill('Outro título');
    await main(page).getByRole('link', { name: 'Cancelar', exact: true }).click();
    await page.waitForURL((url) => !url.search.includes('edit=1'));
    await waitVisible(summary(page, 'Status'));
    log('url:', pathOf(page));
    check(pathOf(page) === `/tasks/${t.id}`, 'the browser goes to "/tasks/<id>"');
    check((await main(page).getByRole('textbox').count()) === 0, 'to read');
    check((await main(page).getByRole('heading', { level: 1 }).innerText()).trim() === 'Escrever o relatório', 'the page shows "Escrever o relatório"');
    check((await getTask(A.cookie, A.acme, t.id)).json.title === 'Escrever o relatório', 'the task is still "Escrever o relatório" in the API');
  },

  async 'CA-24'(page, { A, B }) {
    const t = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório', assigneeId: B.id });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${t.id}?edit=1`);
    await waitVisible(field(page, 'Responsável'));
    check((await chosen(page, 'Responsável').innerText()).trim() === B.email, `the field shows "${B.email}"`);
    await chooseOption(page, 'Responsável', 'Sem responsável');
    await main(page).getByRole('button', { name: 'Salvar', exact: true }).click();
    await page.waitForURL((url) => !url.search.includes('edit=1'));
    await waitVisible(summary(page, 'Responsável'));
    const stored = (await getTask(A.cookie, A.acme, t.id)).json;
    log('stored assignee:', JSON.stringify(stored.assignee));
    check(stored.assignee === null, 'the API got "assigneeId": null (the task has no assignee)');
    const shown = (await summary(page, 'Responsável').innerText()).trim();
    check(shown === 'Sem responsável', 'the page of the task shows "Sem responsável"');
  },

  async 'CA-25'(page, { A }) {
    const urls = [];
    page.on('framenavigated', (frame) => { if (frame === page.mainFrame()) urls.push(frame.url()); });
    const t = await createTask(A.cookie, A.acme, { title: 'Escrever o relatório' });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/tasks/${t.id}`);
    const dialog = await openDeleteDialog(page, 'Escrever o relatório');
    check(await dialog.isVisible(), 'the dialog "Excluir a tarefa Escrever o relatório?"');
    await dialog.getByRole('button', { name: 'Excluir', exact: true }).click();
    check(await waitVisible(main(page).getByRole('status').filter({ hasText: 'Tarefa Escrever o relatório excluída' })),
      'the notice "Tarefa Escrever o relatório excluída"');
    urls.push(page.url());
    log('urls:', JSON.stringify(urls));
    check(new URL(page.url()).pathname === '/tasks', 'the browser is in "/tasks"');
    check(urls.every((u) => !u.includes('delete=1')), 'the URL never had "delete=1"');
    check((await getTask(A.cookie, A.acme, t.id)).status === 404, 'the task is gone in the API');
  },
};

async function a11y(browser, { A, B }) {
  const t = await createTask(A.cookie, A.acme, {
    title: 'Escrever o relatório', status: 'doing', assigneeId: B.id, description: 'Até sexta', dueAt: '2026-12-24T12:00:00.000Z',
  });
  await createTask(A.cookie, A.acme, { title: 'Revisar contrato' });
  const found = [];
  for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
    await context.addInitScript((value) => localStorage.setItem('theme', value), theme);
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await uiLogin(page, A.email);
    const record = async (where) => {
      const v = await violations(page);
      const html = await page.evaluate(() => document.documentElement.className);
      log(`${theme} / ${where} (html class "${html}"): ${v.length ? JSON.stringify(v) : 'no violation'}`);
      found.push(...v);
    };
    await page.goto(`${WEB}/tasks`);
    await waitVisible(main(page).getByRole('link', { name: 'Escrever o relatório' }));
    await record('list at 1440px');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(500);
    await record('list at 390px');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${WEB}/tasks/new`);
    await clickUntil(field(page, 'Prazo'), page.getByRole('grid'));
    await record('/tasks/new with the date picker open');
    await page.goto(`${WEB}/tasks/${t.id}`);
    await openDeleteDialog(page, 'Escrever o relatório');
    await record('/tasks/<id> with the delete dialog open');
    await context.close();
  }
  check(found.length === 0, 'axe finds no violation in any of the pages, in both themes');
}

const all = { ...apiScenarios, ...webScenarios, 'CA-26': true };
if (!all[scenario]) {
  console.error(`Unknown scenario: ${scenario}`);
  process.exit(2);
}
log(`${scenario} against the real API (${API}) and the built web (${WEB})`);
const state = await baseState();
await clearTasks(state.A.cookie, state.A.acme);
let browser;
try {
  if (apiScenarios[scenario]) {
    await apiScenarios[scenario](state);
  } else {
    browser = await chromium.launch();
    if (scenario === 'CA-26') {
      await a11y(browser, state);
    } else {
      const context = await browser.newContext({ javaScriptEnabled: scenario !== 'CA-20' });
      const page = await context.newPage();
      page.setDefaultTimeout(15_000);
      try {
        await webScenarios[scenario](page, state);
      } catch (error) {
        await page.screenshot({ path: join(HERE, `${scenario}-failure.png`), fullPage: true }).catch(() => {});
        throw error;
      }
    }
  }
  log('OK');
} catch (error) {
  log(`FAILED: ${error.message}`);
  process.exitCode = 1;
} finally {
  await browser?.close();
}
