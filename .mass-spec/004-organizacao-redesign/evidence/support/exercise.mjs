// Exercises one scenario of the spec 004-organizacao-redesign against the
// REAL stack: the NestJS API of the build (PostgreSQL and Mailpit of
// `docker compose`) on :4000 and the production build of the web on :3000.
// CA-05 also uses a second API on :4001 whose SMTP is closed; CA-33 a second
// web on :3002 whose API, a proxy on :4002, answers 503 to the preview.
//
// Usage: node exercise.mjs CA-NN
//
// Accounts are made once through the API (register, verify by Mailpit) and
// kept in state.json beside this file: A ana, B bia, C caio, D duda, E eva,
// Z zeca (made last). Each scenario first deletes every organization of
// these accounts, then sets the "Dado" up in the database (organizations,
// memberships and the instant each one joined) and runs the "Quando" and the
// "Então" through the API, Mailpit and the browser. Exits 0 only when every
// check of the scenario holds.
import { execFileSync } from 'node:child_process';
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
const API_NO_MAIL = 'http://localhost:4001';
const WEB = 'http://localhost:3000';
const WEB_DOWN = 'http://localhost:3002';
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

// ── the database, for the "Dado" ──────────────────────────────────────────
function sql(query) {
  return execFileSync(
    'docker',
    ['exec', '-i', 'template-nest-ai-postgres-1', 'psql', '-U', 'app', '-d', 'app',
      '-At', '-v', 'ON_ERROR_STOP=1', '-c', query],
    { encoding: 'utf8' },
  ).trim();
}
const lit = (s) => `'${String(s).replaceAll("'", "''")}'`;

/** Organization `name` with `members`: [who, role, joinedAt?], joined in order. */
function organization(name, members, createdAt = '2026-12-01T12:00:00Z') {
  const id = sql(
    `INSERT INTO organizations (name, created_at, updated_at) VALUES (${lit(name)}, ${lit(createdAt)}, ${lit(createdAt)}) RETURNING id`,
  ).split('\n')[0];
  members.forEach(([who, role, joinedAt], index) => {
    const at = joinedAt ?? new Date(Date.parse('2026-12-01T12:00:00Z') + index * 60_000).toISOString();
    sql(
      `INSERT INTO organization_members (organization_id, user_id, role, created_at) VALUES (${lit(id)}, ${lit(who.id)}, ${lit(role)}, ${lit(at)})`,
    );
  });
  return id;
}

function resetOrganizations(state) {
  const ids = ['A', 'B', 'C', 'D', 'E', 'Z'].map((k) => lit(state[k].id)).join(',');
  sql(
    `DELETE FROM organizations WHERE id IN (SELECT organization_id FROM organization_members WHERE user_id IN (${ids}))`,
  );
}

const rolesIn = (organizationId) =>
  Object.fromEntries(
    sql(
      `SELECT u.email, m.role FROM organization_members m JOIN users u ON u.id = m.user_id WHERE m.organization_id = ${lit(organizationId)}`,
    )
      .split('\n')
      .filter(Boolean)
      .map((line) => line.split('|')),
  );

// ── the API and Mailpit ───────────────────────────────────────────────────
async function api(method, path, { cookie, body, base = API } = {}) {
  const response = await fetch(`${base}${path}`, {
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
  const r = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
  return ((await r.json()).messages ?? []).map((m) => m.ID);
}
const message = async (id) => (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json();

/** The mails to `email` that are not in `before`, waiting up to `ms` for `count`. */
async function newMails(email, before, count = 1, ms = 10_000) {
  const end = Date.now() + ms;
  let ids = [];
  do {
    ids = (await mailIds(email)).filter((id) => !before.includes(id));
    if (ids.length >= count) break;
    await sleep(250);
  } while (Date.now() < end);
  return Promise.all(ids.map(message));
}

async function mailToken(email, path, before = []) {
  for (const m of await newMails(email, before)) {
    const found = new RegExp(`${path}\\?token=([A-Za-z0-9_\\-.%]+)`).exec(`${m.Text}\n${m.HTML}`);
    if (found) return decodeURIComponent(found[1]);
  }
  throw new Error(`No email with ${path} to ${email}`);
}

async function apiLogin(email) {
  await pace('login');
  const r = await api('POST', '/api/v1/auth/login', { body: { email, password: PASSWORD } });
  if (r.status !== 200) throw new Error(`login ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  return r.headers.getSetCookie().find((c) => c.startsWith('__Host-sid=')).split(';')[0];
}

const RUN = Date.now().toString(36);
const fresh = (who) => `${who}-${RUN}@example.com`;

async function baseState() {
  if (existsSync(STATE)) {
    const state = JSON.parse(readFileSync(STATE, 'utf8'));
    for (const k of ['A', 'B', 'C', 'D', 'E', 'Z']) {
      if ((await api('GET', '/api/v1/users/me', { cookie: state[k].cookie })).status !== 200)
        state[k].cookie = await apiLogin(state[k].email);
    }
    writeFileSync(STATE, JSON.stringify(state, null, 2));
    return state;
  }
  const state = {};
  for (const [k, who] of [['A', 'ana'], ['B', 'bia'], ['C', 'caio'], ['D', 'duda'], ['E', 'eva'], ['Z', 'zeca']]) {
    const email = fresh(who);
    await pace('register');
    const r = await api('POST', '/api/v1/auth/register', {
      body: { email, password: PASSWORD, organizationName: 'Primeira' },
    });
    if (r.status !== 201) throw new Error(`register ${email}: ${r.status} ${JSON.stringify(r.json)}`);
    const token = await mailToken(email, '/verify-email');
    const v = await api('POST', '/api/v1/auth/email/verify', { body: { token } });
    if (v.status !== 200) throw new Error(`verify ${email}: ${v.status}`);
    const cookie = await apiLogin(email);
    const me = (await api('GET', '/api/v1/users/me', { cookie })).json;
    state[k] = { email, id: me.id, cookie };
  }
  // 24 accounts that only exist to be members (CA-22): never signed in.
  state.crowd = [];
  for (let i = 1; i <= 24; i++) {
    const email = `membro-${String(i).padStart(2, '0')}-${RUN}@example.com`;
    const id = sql(
      `INSERT INTO users (email, password_hash, email_verified) VALUES (${lit(email)}, 'x', true) RETURNING id`,
    ).split('\n')[0];
    state.crowd.push({ email, id });
  }
  writeFileSync(STATE, JSON.stringify(state, null, 2));
  return state;
}

const orgPath = (id, tab = '') => `/api/v1/organizations/${id}${tab}`;

/** `by` invites `email` to the organization `id`, by the API. */
async function inviteBy(by, id, email, role = 'member') {
  const r = await api('POST', orgPath(id, '/invitations'), { cookie: by.cookie, body: { email, role } });
  if (r.status !== 201) throw new Error(`invite ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json;
}

// ── the browser ───────────────────────────────────────────────────────────
const main = (page) => page.getByRole('main');
const field = (page, label) => page.getByLabel(label, { exact: true }).filter({ visible: true });
const visibleText = (page, text) => page.getByText(text, { exact: true }).filter({ visible: true });
const status = (page) => main(page).getByRole('status').filter({ visible: true });
const sidebar = (page) => page.getByRole('complementary', { name: 'Menu lateral' });
const switcher = (page) => sidebar(page).getByRole('button', { name: /^Organização ativa: / });
const activeIs = (page, name) => waitVisible(sidebar(page).getByRole('button', { name: `Organização ativa: ${name}`, exact: true }));
const tabLinks = (page) => main(page).getByRole('navigation', { name: 'Seções da organização' }).getByRole('link');
const memberMenuButton = (page, email) =>
  main(page).getByRole('button', { name: `Ações de ${email}`, exact: true }).filter({ visible: true });
const dangerCard = (page, title) => main(page).getByRole('region', { name: title }).filter({ visible: true });

async function waitVisible(locator, timeout = 10_000) {
  try {
    await locator.first().waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}
async function waitGone(locator, timeout = 10_000) {
  try {
    await locator.first().waitFor({ state: 'hidden', timeout });
    return true;
  } catch {
    return false;
  }
}
/** Polls `fn` until it returns true, or `ms` passes. */
async function until(fn, ms = 10_000) {
  const end = Date.now() + ms;
  do {
    try {
      if (await fn()) return true;
    } catch {}
    await sleep(200);
  } while (Date.now() < end);
  return false;
}

/** Clicks `trigger` until `target` shows: before hydration a click does nothing. */
async function clickUntil(trigger, target) {
  for (let i = 0; i < 20; i++) {
    await trigger.first().click();
    if (await waitVisible(target, 1_000)) return;
  }
  throw new CheckFailed('the click never opened its target');
}

async function chooseOption(page, label, name) {
  await clickUntil(field(page, label), page.getByRole('listbox'));
  await page.getByRole('option', { name, exact: true }).click();
  await page.waitForTimeout(200);
}

async function openMemberMenu(page, email) {
  const menu = page.getByRole('menu');
  await clickUntil(memberMenuButton(page, email), menu);
  return menu;
}
async function menuItems(page, email) {
  const menu = await openMemberMenu(page, email);
  const items = await menu.getByRole('menuitem').allTextContents();
  await page.keyboard.press('Escape');
  await waitGone(menu);
  return items;
}
async function openDangerDialog(page, title, name, role = 'dialog') {
  const dialog = page.getByRole(role, { name });
  await clickUntil(dangerCard(page, title).getByRole('button', { name: title }), dialog);
  return dialog;
}
async function openInviteDialog(page, name) {
  const dialog = page.getByRole('dialog', { name: `Convidar para a ${name}` });
  await clickUntil(main(page).getByRole('button', { name: 'Convidar', exact: true }).filter({ visible: true }), dialog);
  return dialog;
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
  await page.waitForTimeout(300);
  return (await new AxeBuilder({ page }).analyze()).violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  );
}

/** Signs `email` in by the form; with several organizations, chooses `choose`. */
async function uiLogin(page, email, { choose, web = WEB } = {}) {
  await pace('login');
  await page.goto(`${web}/login`);
  await field(page, 'Email').fill(email);
  await field(page, 'Senha').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 });
  const dialog = page.getByRole('dialog', { name: 'Escolha a organização' });
  if (choose && (await waitVisible(dialog, 3_000))) {
    await dialog.getByRole('button', { name: new RegExp(choose) }).first().click();
    await waitGone(dialog);
  }
  check(await waitVisible(sidebar(page).getByText(email)), `${email} is signed in`);
}

/** Every URL the page goes through, from now on. */
function trackUrls(page) {
  const urls = [];
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) urls.push(new URL(frame.url()));
  });
  return urls;
}

const today = (days = 0) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo' }).format(
    new Date(Date.now() + days * 86_400_000),
  );

// ── the scenarios against the API ─────────────────────────────────────────
const apiScenarios = {
  async 'CA-01'({ A, B, C }) {
    const id = organization('Acme', [[A, 'owner'], [B, 'owner'], [C, 'admin']]);
    const r = await api('POST', orgPath(id, '/transfer'), { cookie: A.cookie, body: { userId: C.id } });
    log('response:', r.status, JSON.stringify(r.json));
    check(r.status === 200, 'the API answers 200');
    check(r.json.id === id && r.json.role === 'admin', 'with the organization and "role": "admin"');
    const list = await api('GET', orgPath(id, '/members'), { cookie: A.cookie });
    const roles = Object.fromEntries(list.json.items.map((m) => [m.email, m.role]));
    log('members:', JSON.stringify(roles));
    check(roles[C.email] === 'owner' && roles[B.email] === 'owner', 'the list shows caio and bia as "owner"');
    check(roles[A.email] === 'admin', 'and ana as "admin"');
  },

  async 'CA-02'({ A, B }) {
    const id = organization('Acme', [[A, 'owner'], [B, 'owner']]);
    const before = rolesIn(id);
    const r = await api('POST', orgPath(id, '/transfer'), { cookie: A.cookie, body: { userId: B.id } });
    log('response:', r.status, r.headers.get('content-type'), JSON.stringify(r.json));
    check(r.status === 409 && r.json.type === '/problems/already_owner', 'the API answers 409 "already_owner"');
    check(same(rolesIn(id), before), 'the roles do not change');
  },

  async 'CA-03'({ A, C, D }) {
    const id = organization('Acme', [[A, 'owner'], [C, 'admin'], [D, 'member']]);
    const before = rolesIn(id);
    const r = await api('POST', orgPath(id, '/transfer'), { cookie: C.cookie, body: { userId: D.id } });
    log('response:', r.status, JSON.stringify(r.json));
    check(r.status === 403 && r.json.type === '/problems/forbidden', 'the API answers 403 "forbidden"');
    check(same(rolesIn(id), before), 'the roles do not change');
  },

  async 'CA-04'({ A, C }) {
    const id = organization('Acme', [[A, 'owner'], [C, 'admin']]);
    const [toC, toA] = [await mailIds(C.email), await mailIds(A.email)];
    const r = await api('POST', orgPath(id, '/transfer'), { cookie: A.cookie, body: { userId: C.id } });
    check(r.status === 200, 'ana transfers the ownership to caio: 200');
    const mails = await newMails(C.email, toC);
    check(mails.length === 1, `the box of caio (${C.email}) gets one email`);
    const [m] = mails;
    log('subject:', m.Subject);
    log('text:', m.Text.replace(/\s+/g, ' ').trim());
    check(m.Subject === 'Você agora é proprietário da Acme', 'with the subject "Você agora é proprietário da Acme"');
    check(m.Text.includes(A.email), `that names ana (${A.email})`);
    check(m.Text.includes(`http://localhost:3000/organizations/${id}`), `and links to /organizations/${id}`);
    // Round 02: the paragraphs of the approved frame 331:214.
    const text = m.Text.replace(/\s+/g, ' ');
    for (const paragraph of [
      `${A.email} passou a você a propriedade da organização Acme.`,
      'Como proprietário, você gerencia os membros, os convites e a organização, e pode transferir a propriedade ou excluir a organização.',
    ]) check(text.includes(paragraph), `with the text of the frame: "${paragraph}"`);
    await sleep(2_000);
    check((await newMails(A.email, toA, 1, 0)).length === 0, 'the box of ana gets no email');
  },

  async 'CA-05'({ A, C }) {
    log(`(the API on ${API_NO_MAIL} sends mail to a closed SMTP port)`);
    const id = organization('Acme', [[A, 'owner'], [C, 'admin']]);
    const toC = await mailIds(C.email);
    const r = await api('POST', orgPath(id, '/transfer'), {
      base: API_NO_MAIL,
      cookie: A.cookie,
      body: { userId: C.id },
    });
    log('response:', r.status, JSON.stringify(r.json));
    check(r.status === 200, 'the API answers 200 with the sending failing');
    const roles = rolesIn(id);
    log('roles in the database:', JSON.stringify(roles));
    check(roles[C.email] === 'owner' && roles[A.email] === 'admin', 'caio is "owner" and ana "admin"');
    check((await newMails(C.email, toC, 1, 2_000)).length === 0, 'no email was sent');
  },

  async 'CA-06'({ A, B, C }) {
    const id = organization('Acme', [[A, 'owner'], [B, 'owner'], [C, 'member']]);
    for (const title of ['Primeira', 'Segunda']) {
      const t = await api('POST', orgPath(id, '/tasks'), { cookie: A.cookie, body: { title } });
      if (t.status !== 201) throw new Error(`task: ${t.status}`);
    }
    // The invitation by bia: the API limits invitations to 10 in 10 minutes per account.
    await inviteBy(B, id, fresh('convidada'));
    const count = () =>
      sql(
        `SELECT (SELECT count(*) FROM tasks WHERE organization_id = ${lit(id)}) || ',' || (SELECT count(*) FROM organization_members WHERE organization_id = ${lit(id)}) || ',' || (SELECT count(*) FROM organization_invitations WHERE organization_id = ${lit(id)})`,
      );
    log('tasks,members,invitations before:', count());
    const r = await api('DELETE', orgPath(id), { cookie: A.cookie });
    log('response:', r.status, JSON.stringify(r.json ?? ''));
    check(r.status === 204 && r.json === undefined, 'the API answers 204, with no body');
    for (const [name, who] of [['ana', A], ['bia', B], ['caio', C]]) {
      const g = await api('GET', orgPath(id), { cookie: who.cookie });
      check(g.status === 404 && g.json.type === '/problems/organization_not_found',
        `GET /organizations/<id> answers 404 "organization_not_found" to ${name}`);
    }
    log('tasks,members,invitations after:', count());
    check(count() === '0,0,0', 'the database has no task, membership or invitation of it');
  },

  async 'CA-07'({ A, C }) {
    const id = organization('Acme', [[A, 'owner'], [C, 'admin']]);
    const r = await api('DELETE', orgPath(id), { cookie: C.cookie });
    log('response:', r.status, JSON.stringify(r.json));
    check(r.status === 403 && r.json.type === '/problems/forbidden', 'the API answers 403 "forbidden"');
    check((await api('GET', orgPath(id), { cookie: A.cookie })).status === 200, 'the organization still exists');
  },

  async 'CA-08'({ A, B, C }) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member'], [C, 'member']]);
    const [toB, toC] = [await mailIds(B.email), await mailIds(C.email)];
    const removed = await api('DELETE', orgPath(id, `/members/${B.id}`), { cookie: A.cookie });
    const left = await api('DELETE', orgPath(id, '/membership'), { cookie: C.cookie });
    check(removed.status === 204 && left.status === 204, 'ana removes bia, and caio leaves: 204 and 204');
    const [m] = await newMails(B.email, toB);
    check(m !== undefined, 'the box of bia gets an email');
    log('subject:', m.Subject);
    log('text:', m.Text.replace(/\s+/g, ' ').trim());
    check(m.Subject === 'Você foi removido da Acme', 'with the subject "Você foi removido da Acme"');
    check(m.Text.includes(A.email), `that names ana (${A.email})`);
    // Round 02: the paragraphs of the approved frame 331:254.
    const text = m.Text.replace(/\s+/g, ' ');
    for (const paragraph of [
      `${A.email} removeu você da organização Acme.`,
      'Você não vê mais as tarefas da Acme. Para voltar, peça um novo convite a um proprietário ou administrador da organização.',
    ]) check(text.includes(paragraph), `with the text of the frame: "${paragraph}"`);
    await sleep(2_000);
    check((await newMails(C.email, toC, 1, 0)).length === 0, 'the box of caio gets no email');
  },

  async 'CA-09'({ A, B, C }) {
    check(!RUN.includes('bia') && !A.email.includes('bia') && !C.email.includes('bia'), 'only bia has "bia" in the email');
    const id = organization('Acme', [[A, 'owner'], [B, 'member'], [C, 'member']]);
    const all = await api('GET', orgPath(id, '/members'), { cookie: C.cookie });
    const r = await api('GET', orgPath(id, '/members?q=BIA'), { cookie: C.cookie });
    log('response:', r.status, JSON.stringify(r.json));
    check(all.json.items.length === 3, 'without q, the three members');
    check(r.status === 200 && same(r.json.items.map((m) => m.email), [B.email]) && r.json.nextCursor === null,
      `"?q=BIA" brings only ${B.email}`);
  },

  async 'CA-10'({ A, D, Z }) {
    // zeca's account was made after the others; he joins first.
    const id = organization('Acme', [[Z, 'owner'], [A, 'member'], [D, 'member']]);
    const pages = [];
    let cursor = null;
    do {
      const r = await api('GET', orgPath(id, `/members?limit=2${cursor ? `&cursor=${cursor}` : ''}`), { cookie: A.cookie });
      if (r.status !== 200) throw new CheckFailed(`page: ${r.status}`);
      pages.push(r.json.items.map((m) => m.email));
      cursor = r.json.nextCursor;
    } while (cursor);
    log('pages:', JSON.stringify(pages));
    check(sql(`SELECT email FROM users WHERE id IN (${[A, D, Z].map((w) => lit(w.id)).join(',')}) ORDER BY created_at DESC LIMIT 1`) === Z.email,
      'zeca has the newest account');
    check(same(pages, [[Z.email, A.email], [D.email]]), 'the pages bring zeca, ana and duda, in that order, no one twice');
  },

  async 'CA-11'({ A, B, C }) {
    const id = organization('Acme', [[A, 'owner'], [B, 'owner'], [C, 'member']]);
    await inviteBy(A, id, fresh('eva-convite'));
    log('ana invites');
    const g = await api('GET', orgPath(id), { cookie: C.cookie });
    log('organization:', JSON.stringify(g.json));
    check(g.json.memberCount === 3 && g.json.ownerCount === 2, '"memberCount": 3 and "ownerCount": 2');
    const list = await api('GET', orgPath(id, '/invitations'), { cookie: B.cookie });
    log('invitations:', JSON.stringify(list.json));
    check(same(list.json.items[0].invitedBy, { id: A.id, email: A.email }), `"invitedBy" is { id of ana, "${A.email}" }`);
  },
};

// ── the scenarios in the browser ──────────────────────────────────────────
const webScenarios = {
  async 'CA-12'({ A, D }, browser) {
    const id = organization('Acme', [[A, 'owner'], [D, 'member']]);
    for (const [who, expected] of [
      [A, ['Geral', 'Membros', 'Convites', 'Zona de perigo']],
      [D, ['Geral', 'Membros', 'Zona de perigo']],
    ]) {
      const page = await browser.newPage();
      await uiLogin(page, who.email);
      await page.goto(`${WEB}/organizations/${id}`);
      await waitVisible(tabLinks(page));
      const tabs = await tabLinks(page).allTextContents();
      log(`tabs of ${who.email}:`, JSON.stringify(tabs));
      check(same(tabs, expected), `${who.email} sees ${expected.join(', ')}`);
      if (who === D) {
        await page.goto(`${WEB}/organizations/${id}/invitations`);
        check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Organização não encontrada' })),
          '"/invitations" shows duda "Organização não encontrada"');
      }
      await page.close();
    }
  },

  async 'CA-13'({ A }, browser) {
    const id = organization('Acme', [[A, 'owner']]);
    const page = await browser.newPage();
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}`);
    check(await activeIs(page, 'Acme'), 'Acme is the active organization');
    await until(async () => (await field(page, 'Nome').inputValue()) === 'Acme');
    await field(page, 'Nome').fill('Acme Brasil');
    await main(page).getByRole('button', { name: 'Salvar' }).click();
    check(await waitVisible(status(page).filter({ hasText: 'Organização salva' })), 'the page shows "Organização salva"');
    check(await until(async () => (await main(page).getByRole('heading', { level: 1 }).textContent()) === 'Acme Brasil'), 'the header shows "Acme Brasil"');
    check(await activeIs(page, 'Acme Brasil'), 'the switcher shows "Acme Brasil"');
    log('url:', page.url());
  },

  async 'CA-14'({ A, D }, browser) {
    const id = organization('Acme', [[A, 'owner'], [D, 'member']], '2026-12-01T12:00:00Z');
    const page = await browser.newPage();
    await uiLogin(page, D.email);
    await page.goto(`${WEB}/organizations/${id}`);
    check(await waitVisible(main(page).getByRole('heading', { level: 1, name: 'Acme' })), 'the page shows "Acme"');
    check((await main(page).getByRole('textbox').count()) === 0, 'with no field of the name');
    check((await main(page).getByRole('button', { name: 'Salvar' }).count()) === 0, 'and no "Salvar"');
    check(await waitVisible(visibleText(page, 'Criada em 01/12/2026')), 'and "Criada em 01/12/2026"');
  },

  async 'CA-15'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner', '2026-12-01T12:00:00Z'], [B, 'member', '2026-12-02T12:00:00Z']]);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/members`);
    const table = main(page).getByRole('table');
    await waitVisible(table);
    const headers = await table.getByRole('columnheader').allTextContents();
    log('columns:', JSON.stringify(headers));
    check(['Membro', 'Papel', 'Desde'].every((h, i) => headers[i] === h), 'the table has "Membro", "Papel" and "Desde"');
    const row = (await table.locator('tbody tr').filter({ hasText: A.email }).innerText()).replace(/\s+/g, ' ');
    log('row of ana:', row);
    check(row.includes(`${A.email} (você)`) || row.includes(`${A.email}(você)`), `the row of ana shows "${A.email} (você)"`);
    check(row.includes('Proprietário') && row.includes('01/12/2026'), 'and "Proprietário" and "01/12/2026"');
    const items = await menuItems(page, A.email);
    log('menu of ana:', JSON.stringify(items));
    check(!items.includes('Remover da organização'), 'her menu has no "Remover da organização"');
  },

  async 'CA-16'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member']]);
    const page = await browser.newPage();
    const urls = trackUrls(page);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/members`);
    const menu = await openMemberMenu(page, B.email);
    await menu.getByRole('menuitem', { name: 'Mudar papel' }).click();
    const dialog = page.getByRole('dialog', { name: `Mudar papel de ${B.email}` });
    check(await waitVisible(dialog), 'the dialog "Mudar papel" opens');
    await chooseOption(page, 'Papel', 'Administrador');
    await dialog.getByRole('button', { name: 'Salvar' }).click();
    check(await waitVisible(status(page).filter({ hasText: `Papel de ${B.email} alterado` })), `the page shows "Papel de ${B.email} alterado"`);
    const row = main(page).locator('tbody tr').filter({ hasText: B.email });
    check(await until(async () => (await row.innerText()).includes('Administrador')), 'the row of bia shows "Administrador"');
    check(rolesIn(id)[B.email] === 'admin', 'bia is admin in the database');
    log('urls:', urls.map(String).join(' '));
    check(urls.every((u) => !u.searchParams.has('changeRole')), 'the URL never had "changeRole"');
  },

  async 'CA-17'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member']]);
    const page = await browser.newPage();
    const urls = trackUrls(page);
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/members`);
    const menu = await openMemberMenu(page, B.email);
    await menu.getByRole('menuitem', { name: 'Remover da organização' }).click();
    const dialog = page.getByRole('alertdialog', { name: `Remover ${B.email} da Acme?` });
    check(await waitVisible(dialog), `the dialog "Remover ${B.email} da Acme?" opens`);
    await dialog.getByRole('button', { name: 'Remover' }).click();
    check(await waitVisible(status(page).filter({ hasText: `${B.email} foi removido da organização` }), 20_000),
      `the page shows "${B.email} foi removido da organização"`);
    check((await main(page).locator('tbody tr').filter({ hasText: B.email }).count()) === 0, 'the table no longer has bia');
    log('urls:', urls.map(String).join(' '));
    check(urls.every((u) => !u.searchParams.has('remove')), 'the URL never had "remove"');
  },

  async 'CA-18'({ A, C, D }, browser) {
    const id = organization('Acme', [[A, 'owner'], [C, 'admin'], [D, 'member']]);
    const page = await browser.newPage();
    await uiLogin(page, C.email);
    await page.goto(`${WEB}/organizations/${id}/members`);
    await waitVisible(main(page).getByText(D.email).filter({ visible: true }));
    const items = await menuItems(page, D.email);
    log('menu of duda:', JSON.stringify(items));
    check(same(items, ['Remover da organização']), 'the row of duda has the menu with "Remover da organização" and no "Mudar papel"');
    check((await memberMenuButton(page, A.email).count()) === 0, 'the row of ana has no menu');
  },

  async 'CA-19'({ A }, browser) {
    const id = organization('Acme', [[A, 'owner']]);
    const eva = fresh('eva-nova');
    const page = await browser.newPage();
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/members`);
    const dialog = await openInviteDialog(page, 'Acme');
    await field(page, 'Email').fill(eva);
    await chooseOption(page, 'Papel', 'Membro');
    await dialog.getByRole('button', { name: 'Convidar', exact: true }).click();
    check(await waitVisible(status(page).filter({ hasText: `Convite enviado para ${eva}` }), 30_000), `the page shows "Convite enviado para ${eva}"`);
    check(await waitGone(dialog), 'the dialog closes');
    const [m] = await newMails(eva, []);
    check(m?.Subject === 'Convite para Acme', `the invitation reaches ${eva} in Mailpit ("${m?.Subject}")`);
  },

  async 'CA-20'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member']]);
    const page = await browser.newPage();
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/members`);
    const dialog = await openInviteDialog(page, 'Acme');
    await field(page, 'Email').fill(B.email);
    await dialog.getByRole('button', { name: 'Convidar', exact: true }).click();
    const error = dialog.getByText('Este email já é de um membro da organização');
    check(await waitVisible(error), 'the error "Este email já é de um membro da organização" shows');
    const described = (await field(page, 'Email').getAttribute('aria-describedby')) ?? '';
    const texts = [];
    for (const id of described.split(' ').filter(Boolean)) {
      texts.push(await page.evaluate((i) => document.getElementById(i)?.textContent ?? '', id));
    }
    log('aria-describedby of Email:', described, JSON.stringify(texts));
    check(texts.some((t) => t.includes('Este email já é de um membro da organização')), 'in the field Email (its description)');
    check(await dialog.isVisible(), 'the dialog stays open');
  },

  async 'CA-21'({ A, B, C }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member'], [C, 'member']]);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await uiLogin(page, C.email);
    await page.goto(`${WEB}/organizations/${id}/members`);
    const rows = main(page).locator('tbody tr');
    await until(async () => (await rows.count()) === 3);
    const search = main(page).getByRole('searchbox', { name: 'Buscar membros' });
    await search.fill('bia');
    await search.press('Enter');
    check(await until(async () => new URL(page.url()).searchParams.get('q') === 'bia'), 'the URL has "q=bia"');
    check(await until(async () => (await rows.count()) === 1 && (await rows.innerText()).includes(B.email)), `the table shows only ${B.email}`);
    await search.fill('zz');
    await search.press('Enter');
    check(await waitVisible(main(page).getByText('Nenhum membro encontrado')), '"zz" shows "Nenhum membro encontrado"');
    check(await waitVisible(main(page).getByRole('link', { name: 'Limpar busca' })), 'and "Limpar busca"');
  },

  async 'CA-22'({ A, crowd }, browser) {
    const id = organization('Acme', [[A, 'owner'], ...crowd.map((m) => [m, 'member'])]);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await uiLogin(page, A.email);
    const path = `/organizations/${id}/members`;
    await page.goto(`${WEB}${path}`);
    const rows = main(page).locator('tbody tr');
    check(await until(async () => (await rows.count()) === 20), 'the first page shows 20');
    await main(page).getByRole('button', { name: 'Carregar mais' }).click();
    check(await until(async () => (await rows.count()) === 25), 'after "Carregar mais", the table shows 25');
    const emails = await rows.locator('td:first-child [tabindex="0"]').allTextContents();
    const expected = [A.email, ...crowd.map((m) => m.email)];
    check(new Set(emails).size === 25 && expected.every((e) => emails.includes(e)), 'the 25 members, none repeated');
    check((await main(page).getByRole('button', { name: 'Carregar mais' }).count()) === 0, '"Carregar mais" is gone');
    log('url:', page.url());
    check(new URL(page.url()).pathname === path && !new URL(page.url()).search.includes('cursor'), 'the URL has no cursor');
  },

  async 'CA-23'({ A }, browser) {
    const id = organization('Acme', [[A, 'owner']]);
    const eva = fresh('eva-reenvio');
    await inviteBy(A, id, eva);
    sql(`UPDATE organization_invitations SET expires_at = '2026-12-22T12:00:00-03:00' WHERE organization_id = ${lit(id)}`);
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/invitations`);
    const row = main(page).locator('tbody tr').filter({ hasText: eva });
    await waitVisible(row);
    const cells = (await row.getByRole('cell').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    log('row:', JSON.stringify(cells));
    check(cells[0] === eva && cells[1] === 'Membro' && cells[2].endsWith(A.email) && cells[3] === '22/12/2026',
      `the row shows "${eva}", "Membro", "${A.email}" and "22/12/2026"`);
    const before = await mailIds(eva);
    const menu = page.getByRole('menu');
    await clickUntil(main(page).getByRole('button', { name: `Ações do convite para ${eva}` }).filter({ visible: true }), menu);
    await menu.getByRole('menuitem', { name: 'Reenviar' }).click();
    check(await waitVisible(status(page).filter({ hasText: `Convite reenviado para ${eva}` }), 30_000), `the page shows "Convite reenviado para ${eva}"`);
    const due = today(7);
    check(await until(async () => (await row.getByRole('cell').nth(3).innerText()).trim() === due), `the row now expires 7 days from today, ${due}`);
    check((await newMails(eva, before)).length === 1, 'the email is sent again');
  },

  async 'CA-24'({ B }, browser) {
    // The owner is bia: the API limits invitations to 10 in 10 minutes per account.
    const id = organization('Acme', [[B, 'owner']]);
    const eva = fresh('eva-cancelada');
    await inviteBy(B, id, eva);
    const page = await browser.newPage();
    await uiLogin(page, B.email);
    await page.goto(`${WEB}/organizations/${id}/invitations`);
    const menu = page.getByRole('menu');
    await clickUntil(main(page).getByRole('button', { name: `Ações do convite para ${eva}` }).filter({ visible: true }), menu);
    await menu.getByRole('menuitem', { name: 'Cancelar convite' }).click();
    const dialog = page.getByRole('alertdialog', { name: `Cancelar o convite para ${eva}?` });
    check(await waitVisible(dialog), `the dialog "Cancelar o convite para ${eva}?" opens`);
    await dialog.getByRole('button', { name: 'Cancelar convite' }).click();
    check(await waitVisible(status(page).filter({ hasText: `Convite para ${eva} cancelado` })), `the page shows "Convite para ${eva} cancelado"`);
    check(await waitVisible(main(page).getByText('Nenhum convite pendente')), 'the tab shows "Nenhum convite pendente"');
    check(await waitVisible(main(page).getByRole('button', { name: 'Convidar', exact: true })), 'and "Convidar"');
  },

  async 'CA-25'({ A, D }, browser) {
    const id = organization('Acme', [[A, 'owner'], [D, 'member']]);
    const page = await browser.newPage();
    await uiLogin(page, D.email);
    await page.goto(`${WEB}/organizations/${id}/danger`);
    const dialog = await openDangerDialog(page, 'Sair da organização', 'Sair da Acme?', 'alertdialog');
    await dialog.getByRole('button', { name: 'Sair', exact: true }).click();
    check(await until(async () => new URL(page.url()).pathname === '/organizations', 20_000), 'the browser goes to "/organizations"');
    check(await waitVisible(status(page).filter({ hasText: 'Você saiu da Acme' })), 'with "Você saiu da Acme"');
    check(rolesIn(id)[D.email] === undefined, 'duda is no longer a member');
  },

  async 'CA-26'({ A, D }, browser) {
    const id = organization('Acme', [[A, 'owner'], [D, 'member']]);
    const page = await browser.newPage();
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/danger`);
    const dialog = await openDangerDialog(page, 'Sair da organização', 'Sair da Acme?');
    check(await waitVisible(dialog.getByText('Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair.')),
      'the dialog tells "Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair."');
    check(await waitVisible(dialog.getByRole('link', { name: 'Transferir a propriedade' })), 'with the link "Transferir a propriedade"');
    check((await dialog.getByRole('button', { name: 'Sair', exact: true }).count()) === 0, 'and no button "Sair"');
  },

  async 'CA-27'({ A, C }, browser) {
    const id = organization('Acme', [[A, 'owner'], [C, 'admin']]);
    const page = await browser.newPage();
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/danger`);
    const dialog = await openDangerDialog(page, 'Transferir a propriedade', 'Transferir a propriedade da Acme');
    await chooseOption(page, 'Novo proprietário', C.email);
    await dialog.getByRole('button', { name: 'Transferir', exact: true }).click();
    check(await waitVisible(status(page).filter({ hasText: `A propriedade foi transferida para ${C.email}` }), 30_000),
      `the page shows "A propriedade foi transferida para ${C.email}"`);
    const header = (await main(page).locator('header').first().innerText()).replace(/\s+/g, ' ');
    log('header:', header);
    check(header.includes('Administrador'), 'the header shows the role "Administrador"');
    check((await dangerCard(page, 'Transferir a propriedade').count()) === 0 && (await dangerCard(page, 'Excluir a organização').count()) === 0,
      'the tab no longer has the cards "Transferir a propriedade" and "Excluir a organização"');
    const roles = rolesIn(id);
    check(roles[C.email] === 'owner' && roles[A.email] === 'admin', 'caio is owner and ana admin in the database');
  },

  async 'CA-28'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'owner']]);
    const page = await browser.newPage();
    await uiLogin(page, A.email);
    await page.goto(`${WEB}/organizations/${id}/danger`);
    const card = dangerCard(page, 'Transferir a propriedade');
    check(await waitVisible(card.getByText('Convide alguém ou promova um membro antes de transferir.')),
      'the card "Transferir a propriedade" tells "Convide alguém ou promova um membro antes de transferir."');
    check((await card.getByRole('button').count()) === 0, 'and has no button');
  },

  async 'CA-29'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner']]);
    organization('Beta', [[B, 'owner'], [A, 'member']]);
    const page = await browser.newPage();
    await uiLogin(page, A.email, { choose: 'Acme' });
    await page.goto(`${WEB}/organizations/${id}/danger`);
    check(await activeIs(page, 'Acme'), 'Acme is the active organization');
    const dialog = await openDangerDialog(page, 'Excluir a organização', 'Excluir a Acme?');
    const confirm = dialog.getByRole('button', { name: 'Excluir', exact: true });
    await field(page, 'Digite Acme para confirmar').fill('Acm');
    check(await confirm.isDisabled(), 'with "Acm", "Excluir" is disabled');
    await field(page, 'Digite Acme para confirmar').fill('Acme');
    check(await until(() => confirm.isEnabled()), 'with "Acme", "Excluir" is enabled');
    await confirm.click();
    check(await until(async () => new URL(page.url()).pathname === '/organizations', 20_000), 'the browser goes to "/organizations"');
    check(await waitVisible(status(page).filter({ hasText: 'Acme foi excluída' })), 'with "Acme foi excluída"');
    check(await activeIs(page, 'Beta'), 'the switcher shows "Beta"');
    check(sql(`SELECT count(*) FROM organizations WHERE id = ${lit(id)}`) === '0', 'Acme is gone from the database');
  },

  async 'CA-30'({ A, B, C, D }, browser) {
    const acme = organization('Acme', [[A, 'owner'], [B, 'member'], [C, 'member']], '2026-12-01T12:00:00Z');
    organization('Beta', [[D, 'owner'], [A, 'member']], '2026-12-02T12:00:00Z');
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await uiLogin(page, A.email, { choose: 'Acme' });
    await page.goto(`${WEB}/organizations`);
    const table = main(page).getByRole('table');
    await waitVisible(table.locator('tbody tr'));
    const headers = await table.getByRole('columnheader').allTextContents();
    log('columns:', JSON.stringify(headers));
    check(same(headers, ['Organização', 'Seu papel', 'Membros']), 'the table has "Organização", "Seu papel" and "Membros"');
    const cells = async (name) =>
      (await table.locator('tbody tr').filter({ hasText: name }).getByRole('cell').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    const [a, b] = [await cells('Acme'), await cells('Beta')];
    log('Acme:', JSON.stringify(a), 'Beta:', JSON.stringify(b));
    check(/Acme.*Ativa/.test(a[0]) && a[1] === 'Proprietário' && a[2] === '3', 'the row of Acme shows "Proprietário", "3" and "Ativa"');
    check(!b[0].includes('Ativa') && b[1] === 'Membro' && b[2] === '2', 'the row of Beta shows "Membro" and "2", without "Ativa"');
    void acme;
  },

  async 'CA-31'({ E }, browser) {
    const page = await browser.newPage();
    await uiLogin(page, E.email);
    await page.goto(`${WEB}/organizations`);
    check(await waitVisible(main(page).getByText('Você não participa de nenhuma organização')), 'the page shows "Você não participa de nenhuma organização"');
    const link = main(page).getByRole('link', { name: 'Criar organização' }).filter({ visible: true });
    check((await link.getAttribute('href')) === '/organizations/new', 'and "Criar organização", to "/organizations/new"');
    await link.click();
    check(await until(async () => new URL(page.url()).pathname === '/organizations/new'), 'the link opens "/organizations/new"');
  },

  async 'CA-32'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member']]);
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await pace('login');
    await page.goto(`${WEB}/login`);
    await field(page, 'Email').fill(A.email);
    await field(page, 'Senha').fill(PASSWORD);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/login'));
    await page.goto(`${WEB}/organizations/${id}/members`);
    const html = await page.content();
    check(await waitVisible(main(page).getByRole('table')), 'the page shows the table of the members');
    check(html.includes(A.email) && html.includes(B.email), 'with ana and bia in it');
    const text = await main(page).innerText();
    log('main:', text.replace(/\s+/g, ' '));
    check(text.includes('Para gerenciar a organização, ligue o JavaScript do navegador.'),
      'and "Para gerenciar a organização, ligue o JavaScript do navegador." in the text the page shows');
    await page.screenshot({ path: join(HERE, '..', 'CA-32-no-javascript-1280.png') });
    log('screenshot: evidence/CA-32-no-javascript-1280.png');
    await context.close();
  },

  async 'CA-33'({ B }, browser) {
    log(`(the web on ${WEB_DOWN} reaches the API by a proxy that answers 503 to the preview)`);
    const id = organization('Acme', [[B, 'owner']]);
    const invitee = fresh('convite-503');
    const before = await mailIds(invitee);
    await inviteBy(B, id, invitee);
    const token = await mailToken(invitee, '/accept-invitation', before);
    const page = await browser.newPage();
    for (const path of [`/accept-invitation?token=${token}`, `/register?invitation=${token}`]) {
      await page.goto(`${WEB_DOWN}${path}`);
      check(await waitVisible(main(page).getByText('Não foi possível carregar o convite agora.')) &&
        (await main(page).getByText('Tente de novo em instantes.').isVisible()),
        `${path.split('?')[0]} shows "Não foi possível carregar o convite agora. Tente de novo em instantes."`);
      log('main:', (await main(page).innerText()).replace(/\s+/g, ' '));
      check(await waitVisible(main(page).getByRole('link', { name: 'Tentar de novo' }).or(main(page).getByRole('button', { name: 'Tentar de novo' }))),
        'and "Tentar de novo"');
      check((await page.getByText('Algo deu errado').count()) === 0, 'not the generic error page');
    }
  },

  async 'CA-34'({ A, B }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member', '2026-12-01T12:00:00Z']]);
    const page = await browser.newPage();
    await uiLogin(page, A.email);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${WEB}/organizations/${id}/members`);
    const item = main(page).getByRole('listitem').filter({ hasText: B.email });
    check(await waitVisible(item), `bia shows in an item with "${B.email}"`);
    check(!(await main(page).getByRole('table').isVisible()), 'the page has no table in sight');
    const text = (await item.innerText()).replace(/\s+/g, ' ');
    log('item:', text);
    check(text.includes('Membro') && text.includes('01/12/2026'), 'with "Membro" and "01/12/2026"');
    check(await item.getByRole('button', { name: `Ações de ${B.email}` }).isVisible(), 'and the menu "⋯"');
  },

  async 'CA-35'({ A, B, C, D }, browser) {
    const id = organization('Acme', [[A, 'owner'], [B, 'member'], [C, 'admin'], [D, 'member']]);
    for (const email of [fresh('eva-a11y'), `roberta.vasconcelos.nogueira-${RUN}@consultoria-exemplo-internacional.com.br`]) {
      // By caio, an admin: the API limits invitations to 10 in 10 minutes per account.
      await inviteBy(C, id, email);
    }
    const area = `${WEB}/organizations/${id}`;
    const found = [];
    for (const theme of ['light', 'dark']) {
      const context = await browser.newContext({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
      await context.addInitScript((value) => localStorage.setItem('theme', value), theme);
      const page = await context.newPage();
      await uiLogin(page, A.email);
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 });
        const at = (what) => `${theme} ${width} ${what}`;
        for (const [path, ready] of [
          [`${WEB}/organizations`, main(page).getByRole('heading', { name: 'Organizações' })],
          [area, main(page).getByRole('heading', { level: 1 })],
          [`${area}/members`, main(page).getByText(B.email).filter({ visible: true })],
          [`${area}/invitations`, main(page).getByText('Convidado por').or(main(page).getByText(A.email)).filter({ visible: true })],
          [`${area}/danger`, dangerCard(page, 'Excluir a organização')],
        ]) {
          await page.goto(path);
          check(await waitVisible(ready, 15_000), at(`${new URL(path).pathname} is in the page`));
          await page.waitForLoadState('networkidle');
          const v = await violations(page);
          found.push(...v.map((x) => at(`${new URL(path).pathname}: ${x}`)));
          log(at(`${new URL(path).pathname}: ${v.length} violation(s)`));
        }
        await page.goto(`${area}/members`);
        await waitVisible(main(page).getByText(B.email).filter({ visible: true }));
        const invite = await openInviteDialog(page, 'Acme');
        let v = await violations(page);
        found.push(...v.map((x) => at(`dialog Convidar: ${x}`)));
        log(at(`dialog Convidar: ${v.length} violation(s)`));
        await page.keyboard.press('Escape');
        await waitGone(invite);
        const menu = await openMemberMenu(page, B.email);
        await menu.getByRole('menuitem', { name: 'Mudar papel' }).click();
        const role = page.getByRole('dialog', { name: `Mudar papel de ${B.email}` });
        await waitVisible(role);
        v = await violations(page);
        found.push(...v.map((x) => at(`dialog Mudar papel: ${x}`)));
        log(at(`dialog Mudar papel: ${v.length} violation(s)`));
        await page.keyboard.press('Escape');
        await waitGone(role);
        await page.goto(`${area}/danger`);
        for (const [title, name] of [
          ['Transferir a propriedade', 'Transferir a propriedade da Acme'],
          ['Excluir a organização', 'Excluir a Acme?'],
        ]) {
          const dialog = await openDangerDialog(page, title, name);
          v = await violations(page);
          found.push(...v.map((x) => at(`dialog ${title}: ${x}`)));
          log(at(`dialog ${title}: ${v.length} violation(s)`));
          await page.keyboard.press('Escape');
          await waitGone(dialog);
        }
      }
      await context.close();
    }
    for (const f of found) log('violation:', f);
    check(found.length === 0, 'axe finds no violation in the 4 tabs, /organizations and the 4 dialogs, at 1440 and 390, Claro and Escuro');
  },
};

// Not a scenario: the pages of the real stack, to set beside the frames.
webScenarios.shots = async ({ A, B, C, D }, browser) => {
  const id = organization('Acme', [[A, 'owner'], [B, 'admin'], [C, 'member'], [D, 'member']]);
  organization('Beta', [[D, 'owner'], [A, 'member']], '2026-12-02T12:00:00Z');
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await uiLogin(page, A.email, { choose: 'Acme' });
  for (const [width, path, file, ready] of [
    [1440, '/organizations', 'real-organizations-1440.png', main(page).locator('tbody tr')],
    [1440, `/organizations/${id}/members`, 'real-members-owner-1440.png', main(page).locator('tbody tr')],
    [1440, `/organizations/${id}/danger`, 'real-danger-owner-1440.png', dangerCard(page, 'Excluir a organização')],
    [390, `/organizations/${id}/members`, 'real-members-owner-390.png', main(page).getByRole('listitem')],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${WEB}${path}`);
    await waitVisible(ready, 15_000);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: join(HERE, file), fullPage: true });
    log(`screenshot: ${file}`);
  }
};

// ── run ───────────────────────────────────────────────────────────────────
const state = await baseState();
resetOrganizations(state);
try {
  if (apiScenarios[scenario]) {
    log(`${scenario} against the real API (${API}), PostgreSQL and Mailpit (${MAILPIT})`);
    await apiScenarios[scenario](state);
  } else if (webScenarios[scenario]) {
    log(`${scenario} against the built web (${WEB}) and the real API (${API})`);
    const browser = await chromium.launch();
    try {
      await webScenarios[scenario](state, browser);
    } finally {
      await browser.close();
    }
  } else {
    throw new Error(`unknown scenario ${scenario}`);
  }
  log('OK');
} catch (error) {
  if (error instanceof CheckFailed) {
    console.log(`FAILED: ${error.message}`);
  } else {
    console.log(`ERROR: ${error.stack ?? error}`);
  }
  process.exitCode = 1;
} finally {
  resetOrganizations(state);
}
