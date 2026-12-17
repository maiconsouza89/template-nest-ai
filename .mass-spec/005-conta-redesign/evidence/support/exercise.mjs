// Exercises one scenario of the spec 005-conta-redesign against the REAL
// stack: the NestJS API of the build (PostgreSQL and Mailpit of `docker
// compose`) on :4000, with TRUST_PROXY=loopback, as behind the web, and the
// production build of the web on :3000, whose API_URL is :4000. CA-20 also
// uses a second API on :4001 whose SMTP is closed.
//
// Usage: node exercise.mjs CA-NN
//
// Each run makes its own accounts, with a tag of the run in the email, through
// the API (register, then the email verified and the organization of the
// sign-up removed in the database, unless the scenario keeps it), sets the
// rest of the "Dado" up in the database, and runs the "Quando" and the
// "Então" through the API, Mailpit and the browser. No state is kept in this
// folder. Each request carries an X-Forwarded-For of its own, so the limits
// by IP of the login and of the sign-up do not pace the run. Exits 0 only
// when every check of the scenario holds.
import { createHash, randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const REPO = '/home/ubuntu/projects/pessoal/template-nest-ai';
const require = createRequire(join(REPO, 'apps/web/package.json'));
const { chromium } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

const API = 'http://localhost:4000/api/v1';
const API_NO_MAIL = 'http://localhost:4001/api/v1';
const WEB = 'http://localhost:3000';
const MAILPIT = 'http://localhost:8025/api/v1';
const PASSWORD = 'senha-forte-do-teste-123';
const NEW_PASSWORD = 'outra-senha-forte-do-teste';
const CHROME_ON_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const FIREFOX_ON_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14.5; rv:133.0) Gecko/20100101 Firefox/133.0';
const SAFARI_ON_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const SOLE_OWNER =
  'Você é o único proprietário destas organizações. Transfira a propriedade ou exclua cada uma antes de excluir a sua conta.';
const TO_DELETE =
  'Estas organizações, em que você é o único membro, serão excluídas junto, com as tarefas delas:';
const NO_SCRIPT = 'Para gerenciar a conta, ligue o JavaScript do navegador.';

const scenario = process.argv[2];
const RUN = `${Date.now().toString(36)}${randomBytes(2).toString('hex')}`;
const STARTED = new Date();
const mailOf = (who) => `${who}.${RUN}@example.com`;

const log = (...args) => console.log(...args);
class CheckFailed extends Error {}
function check(condition, message) {
  if (!condition) throw new CheckFailed(message);
  log(`ok: ${message}`);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let ipCount = 0;
const nextIp = () => {
  ipCount += 1;
  return `198.18.${(process.pid + ipCount) % 250}.${(ipCount * 7) % 250}`;
};

// ── the database, for the "Dado" ──────────────────────────────────────────
function sql(query) {
  return execFileSync(
    'docker',
    ['exec', '-i', 'template-nest-ai-postgres-1', 'psql', '-U', 'app', '-d', 'app',
      '-At', '-v', 'ON_ERROR_STOP=1', '-c', query],
    { encoding: 'utf8' },
  ).trim();
}
const lit = (s) => (s === null ? 'NULL' : `'${String(s).replaceAll("'", "''")}'`);

/** Organization `name` with `members`: [account, role], in order. Its id. */
function organization(name, members) {
  const id = sql(`INSERT INTO organizations (name) VALUES (${lit(name)}) RETURNING id`).split('\n')[0];
  members.forEach(([who, role], index) => {
    const at = new Date(Date.now() - (members.length - index) * 60_000).toISOString();
    sql(`INSERT INTO organization_members (organization_id, user_id, role, created_at) VALUES (${lit(id)}, ${lit(who.id)}, ${lit(role)}, ${lit(at)})`);
  });
  return id;
}
/** A pending invitation of `organizationId` to `email`; the token of its link. */
function invitation(organizationId, email, invitedBy) {
  const token = randomBytes(32).toString('base64url');
  const hash = createHash('sha256').update(token).digest('hex');
  sql(`INSERT INTO organization_invitations (organization_id, email, role, invited_by, token_hash, expires_at) VALUES (${lit(organizationId)}, ${lit(email)}, 'member', ${lit(invitedBy?.id ?? null)}, ${lit(hash)}, now() + interval '1 day')`);
  return token;
}
const organizationExists = (id) => sql(`SELECT count(*) FROM organizations WHERE id = ${lit(id)}`) === '1';
const accountExists = (email) => sql(`SELECT count(*) FROM users WHERE email = ${lit(email)}`) === '1';
/** Organizations of this run with members and no owner. */
const ownerless = () =>
  sql(`SELECT count(*) FROM organizations o WHERE EXISTS (SELECT 1 FROM organization_members m WHERE m.organization_id = o.id) AND NOT EXISTS (SELECT 1 FROM organization_members m WHERE m.organization_id = o.id AND m.role = 'owner')`);

// ── the API ───────────────────────────────────────────────────────────────
async function api(method, path, { cookie, body, ua, ip, base = API } = {}) {
  const headers = { 'X-Forwarded-For': ip ?? nextIp() };
  if (cookie) headers.Cookie = cookie;
  if (ua) headers['User-Agent'] = ua;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  const setCookie = res.headers.getSetCookie();
  const sid = setCookie.find((c) => c.startsWith('__Host-sid='));
  return {
    status: res.status,
    headers: res.headers,
    body: json,
    text,
    setCookie,
    cookie: sid ? sid.split(';')[0] : undefined,
  };
}
const sessionIdOf = (cookie) =>
  createHash('sha256').update(cookie.slice(cookie.indexOf('=') + 1)).digest('base64url');

async function login(email, { ua = CHROME_ON_WINDOWS, password = PASSWORD, base } = {}) {
  return api('POST', '/auth/login', { body: { email, password }, ua, base });
}
async function signedIn(email, options) {
  const res = await login(email, options);
  if (res.status !== 200 || !res.cookie) throw new Error(`login of ${email}: ${res.status} ${res.text}`);
  return res.cookie;
}

/**
 * An account of this run, through the API: `name` (or none, as an account
 * from before the name), verified, without the organization of the sign-up
 * unless `keepOrganization`, and signed in once.
 */
async function account(who, { name = who, keepOrganization = false, email = mailOf(who), verified = true } = {}) {
  const res = await api('POST', '/auth/register', {
    body: { name: name ?? 'Provisório', email, password: PASSWORD },
  });
  if (res.status !== 201) throw new Error(`register of ${email}: ${res.status} ${res.text}`);
  const id = res.body.id;
  if (name === null) sql(`UPDATE users SET name = NULL WHERE id = ${lit(id)}`);
  if (verified) sql(`UPDATE users SET email_verified = true WHERE id = ${lit(id)}`);
  if (!keepOrganization) {
    sql(`DELETE FROM organizations WHERE id IN (SELECT organization_id FROM organization_members WHERE user_id = ${lit(id)})`);
  }
  const cookie = await signedIn(email);
  return { id, email, name, cookie };
}

// ── Mailpit ───────────────────────────────────────────────────────────────
async function mailsTo(email, { wait = 15_000 } = {}) {
  const deadline = Date.now() + wait;
  for (;;) {
    const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages = [] } = await res.json();
    const recent = messages.filter((m) => new Date(m.Created) >= new Date(STARTED.getTime() - 2000));
    if (recent.length || Date.now() > deadline) {
      return Promise.all(
        recent.map(async (m) => (await fetch(`${MAILPIT}/message/${m.ID}`)).json()),
      );
    }
    await sleep(500);
  }
}
/** Every mail of this run, by the tag in the address. */
async function mailsOfRun() {
  const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(RUN)}`);
  const { messages = [] } = await res.json();
  return messages;
}

// ── the browser ───────────────────────────────────────────────────────────
let browser;
async function newPage({ ua, javaScriptEnabled = true, width = 1440, theme } = {}) {
  browser ??= await chromium.launch();
  const context = await browser.newContext({
    baseURL: WEB,
    viewport: { width, height: 900 },
    javaScriptEnabled,
    ...(ua && { userAgent: ua }),
    // As a client behind its own address: the web repeats it to the API.
    extraHTTPHeaders: { 'X-Forwarded-For': nextIp() },
  });
  if (theme) {
    await context.addInitScript((value) => localStorage.setItem('theme', value), theme);
  }
  const page = await context.newPage();
  return page;
}
const main = (page) => page.getByRole('main');
const sidebar = (page) => page.getByRole('complementary', { name: 'Menu lateral' });
const field = (page, label) => page.getByLabel(label, { exact: true }).filter({ visible: true });
const visibleText = (page, text) => page.getByText(text, { exact: true }).filter({ visible: true });
const fieldError = (page, label) =>
  page.getByRole('group').filter({ has: page.getByLabel(label, { exact: true }), visible: true })
    .locator('[data-slot="field-error"]');
const accountMenu = (page) => sidebar(page).getByRole('button', { name: /^Menu da conta/ });
const accountHeader = (page) =>
  main(page).locator('header').filter({ has: page.locator('[data-slot="person-name"]'), visible: true });
const tabs = (page) => page.getByRole('navigation', { name: 'Seções da conta' });
const sessionRows = (page) => main(page).getByRole('list', { name: 'Sessões ativas' }).getByRole('listitem');
const dangerCard = (page) => main(page).getByRole('region', { name: 'Excluir conta' }).filter({ visible: true });

async function until(fn, message, timeout = 10_000) {
  const deadline = Date.now() + timeout;
  let last;
  for (;;) {
    try {
      last = await fn();
      if (last) return last;
    } catch (error) {
      last = error;
    }
    if (Date.now() > deadline) throw new CheckFailed(`${message} (last: ${last})`);
    await sleep(200);
  }
}
async function clickUntilVisible(trigger, target) {
  await until(async () => {
    await trigger.click();
    await target.waitFor({ state: 'visible', timeout: 1_000 });
    return true;
  }, 'the dialog opens');
}
async function webLogin(page, email, password = PASSWORD) {
  await page.goto('/login');
  await field(page, 'Email').fill(email);
  await field(page, 'Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15_000 });
}
async function violations(page) {
  await until(async () => (await page.title()).trim().length > 0, 'the page has a title');
  await page.evaluate(() =>
    Promise.allSettled(
      document.getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map(({ finished }) => finished),
    ),
  );
  return (await new AxeBuilder({ page }).analyze()).violations;
}

// ── the scenarios ─────────────────────────────────────────────────────────
const scenarios = {
  // ── API ──
  async 'CA-01'() {
    const email = mailOf('ana');
    const res = await api('POST', '/auth/register', { body: { name: 'Ana Souza', email, password: PASSWORD } });
    check(res.status === 201, `POST /auth/register without organizationName answers 201 (got ${res.status})`);
    const cookie = await signedIn(email);
    const me = await api('GET', '/users/me', { cookie });
    check(me.body.name === 'Ana Souza', `GET /users/me has "name": "Ana Souza" (got ${JSON.stringify(me.body.name)})`);
    const orgs = await api('GET', '/organizations', { cookie });
    log('GET /organizations', JSON.stringify(orgs.body.items.map(({ name, role }) => ({ name, role }))));
    check(orgs.body.items.length === 1, 'one organization only');
    check(orgs.body.items[0].name === 'Minha organização' && orgs.body.items[0].role === 'owner',
      '"Minha organização", with Ana as owner');
  },

  async 'CA-02'() {
    const email = mailOf('ana');
    const res = await api('POST', '/auth/register', { body: { email, password: PASSWORD, organizationName: 'Acme' } });
    log('answer', res.status, res.text);
    check(res.status === 400 && res.body.type === '/problems/validation_error', '400 validation_error');
    check(!accountExists(email), 'no account created');
  },

  async 'CA-03'() {
    const ana = await account('ana', { name: null });
    check((await api('GET', '/users/me', { cookie: ana.cookie })).body.name === null, 'the account starts without a name');
    const res = await api('PATCH', '/users/me', { cookie: ana.cookie, body: { name: '  Ana Souza  ' } });
    check(res.status === 200 && res.body.name === 'Ana Souza', `PATCH answers 200 with "Ana Souza" (got ${res.status} ${JSON.stringify(res.body?.name)})`);
    const me = await api('GET', '/users/me', { cookie: ana.cookie });
    check(me.body.name === 'Ana Souza', 'GET /users/me has "Ana Souza"');
  },

  async 'CA-04'() {
    const ana = await account('ana', { name: 'Ana Souza' });
    const res = await api('PATCH', '/users/me', { cookie: ana.cookie, body: { name: '   ' } });
    log('answer', res.status, res.text);
    check(res.status === 400 && res.body.type === '/problems/validation_error', '400 validation_error');
    const me = await api('GET', '/users/me', { cookie: ana.cookie });
    check(me.body.name === 'Ana Souza', 'the name is still "Ana Souza"');
  },

  async 'CA-05'() {
    const ana = await account('ana', { name: 'Ana Souza' });
    const bia = await account('bia', { name: null });
    const acme = organization('Acme', [[ana, 'owner'], [bia, 'member']]);
    const created = await api('POST', `/organizations/${acme}/tasks`, {
      cookie: ana.cookie, body: { title: 'Revisar contrato', assigneeId: bia.id },
    });
    check(created.status === 201, `Ana creates the task (got ${created.status} ${created.text})`);
    const sent = await api('POST', `/organizations/${acme}/invitations`, {
      cookie: ana.cookie, body: { email: mailOf('eva'), role: 'member' },
    });
    check(sent.status === 201, `Ana invites eva (got ${sent.status})`);
    const task = await api('GET', `/organizations/${acme}/tasks/${created.body.id}`, { cookie: ana.cookie });
    log('task author/assignee', JSON.stringify({ author: task.body.author, assignee: task.body.assignee }));
    check(same(task.body.author, { id: ana.id, email: ana.email, name: 'Ana Souza' }), 'author has "name": "Ana Souza"');
    check(same(task.body.assignee, { id: bia.id, email: bia.email, name: null }), 'assignee has "name": null');
    const members = await api('GET', `/organizations/${acme}/members`, { cookie: ana.cookie });
    const byId = Object.fromEntries(members.body.items.map((m) => [m.userId, m]));
    log('members', JSON.stringify(members.body.items.map(({ email, name, role }) => ({ email, name, role }))));
    check(byId[ana.id]?.name === 'Ana Souza', 'member Ana has "name": "Ana Souza"');
    check(byId[bia.id]?.name === null, 'member Bia has "name": null');
    const invitations = await api('GET', `/organizations/${acme}/invitations`, { cookie: ana.cookie });
    log('invitedBy', JSON.stringify(invitations.body.items.map((i) => i.invitedBy)));
    check(same(invitations.body.items[0]?.invitedBy, { id: ana.id, email: ana.email, name: 'Ana Souza' }),
      'the invitation has "invitedBy" with "name": "Ana Souza"');
  },

  async 'CA-06'() {
    const ana = await account('ana');
    const a = ana.cookie;
    const b = await signedIn(ana.email, { ua: FIREFOX_ON_MAC });
    const res = await api('POST', '/users/me/password', { cookie: a, body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD } });
    check(res.status === 204, `POST /users/me/password answers 204 (got ${res.status})`);
    check(res.cookie && res.cookie !== a, 'browser A gets a new cookie');
    check((await api('GET', '/users/me', { cookie: res.cookie })).status === 200, 'the session of browser A goes on');
    check((await api('GET', '/users/me', { cookie: b })).status === 401, 'the session of browser B gets 401');
    check((await login(ana.email, { password: NEW_PASSWORD })).status === 200, 'the login with the new password is accepted');
    check((await login(ana.email, { password: PASSWORD })).status === 401, 'the login with the old one is refused');
  },

  async 'CA-07'() {
    const ana = await account('ana');
    const res = await api('POST', '/users/me/password', { cookie: ana.cookie, body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD } });
    check(res.status === 204, 'the password changes');
    const mails = await until(async () => {
      const all = await mailsTo(ana.email);
      return all.filter((m) => m.Subject === 'Sua senha foi alterada').length ? all : null;
    }, 'the mail arrives');
    const mail = mails.find((m) => m.Subject === 'Sua senha foi alterada');
    log('subject:', mail.Subject);
    log('text:', mail.Text.trim().replace(/\s+/g, ' ').slice(0, 300));
    check(mail.To[0].Address === ana.email, `to ${ana.email}`);
    // The mail of the reset: the same template, PasswordChangedNotifier.
    check(/desconectad/.test(mail.Text), 'it tells the other sessions were signed out, as the mail of the reset');
  },

  async 'CA-08'() {
    const ana = await account('ana');
    const b = await signedIn(ana.email, { ua: FIREFOX_ON_MAC });
    const res = await api('POST', '/users/me/password', { cookie: ana.cookie, body: { currentPassword: 'nao-e-a-senha', newPassword: NEW_PASSWORD } });
    log('answer', res.status, res.text);
    check(res.status === 422 && res.body.type === '/problems/invalid_password', '422 invalid_password');
    check((await login(ana.email)).status === 200, 'the login with the password of before is accepted');
    check((await api('GET', '/users/me', { cookie: b })).status === 200, 'the session of browser B goes on');
  },

  async 'CA-09'() {
    const ana = await account('ana');
    const statuses = [];
    let last;
    for (let i = 0; i < 11; i++) {
      last = await api('POST', '/users/me/password', {
        cookie: ana.cookie,
        ip: i % 2 ? '203.0.113.1' : '203.0.113.2',
        body: { currentPassword: 'nao-e-a-senha', newPassword: NEW_PASSWORD },
      });
      statuses.push(last.status);
    }
    log('statuses, from two IPs taking turns:', statuses.join(' '));
    check(statuses.slice(0, 10).every((s) => s === 422), 'the first 10 answer 422');
    check(last.status === 429, 'the 11th gets 429');
    check(Number(last.headers.get('retry-after')) > 0, `with Retry-After: ${last.headers.get('retry-after')}`);
  },

  async 'CA-10'() {
    const ana = await account('ana');
    const a = await signedIn(ana.email, { ua: CHROME_ON_WINDOWS });
    // The session of the sign-up of `account()` goes too, to have two.
    await api('DELETE', `/users/me/sessions/${sessionIdOf(ana.cookie)}`, { cookie: a });
    const b = await signedIn(ana.email, { ua: 'curl/8.5.0' });
    const res = await api('GET', '/users/me/sessions', { cookie: b });
    log('GET /users/me/sessions', JSON.stringify(res.body));
    const items = res.body.items;
    check(items.length === 2, 'two sessions');
    check(items[0].id === sessionIdOf(b) && items[0].current === true && items[0].browser === null && items[0].os === null,
      'the one of browser B first, current, browser and os null');
    check(items[1].id === sessionIdOf(a) && items[1].current === false && items[1].browser === 'Chrome' && items[1].os === 'Windows',
      'the one of browser A, not current, Chrome on Windows');
    check(items.every((i) => same(Object.keys(i).sort(), ['browser', 'createdAt', 'current', 'id', 'lastActiveAt', 'os'])),
      'each item has only id, current, browser, os, createdAt and lastActiveAt');
    check(!/Mozilla|curl|198\.18\.|127\.0\.0\.1|::1/.test(res.text), 'no IP nor user agent in the answer');
    const kept = sql(`SELECT metadata FROM sessions WHERE id = ${lit(sessionIdOf(a))}`);
    log('what the API keeps of session A (never answered):', kept);
  },

  async 'CA-11'() {
    const ana = await account('ana');
    const b = await signedIn(ana.email, { ua: FIREFOX_ON_MAC });
    const res = await api('DELETE', `/users/me/sessions/${sessionIdOf(b)}`, { cookie: ana.cookie });
    check(res.status === 204, `DELETE answers 204 (got ${res.status})`);
    check((await api('GET', '/users/me', { cookie: b })).status === 401, 'the session of browser B gets 401');
    check((await api('GET', '/users/me', { cookie: ana.cookie })).status === 200, 'the one of browser A goes on');
  },

  async 'CA-12'() {
    const ana = await account('ana');
    const bia = await account('bia');
    const biaSessions = await api('GET', '/users/me/sessions', { cookie: bia.cookie });
    const biaId = biaSessions.body.items[0].id;
    const first = await api('DELETE', `/users/me/sessions/${biaId}`, { cookie: ana.cookie });
    log('first', first.status, first.text);
    check(first.status === 404 && first.body.type === '/problems/session_not_found', '404 session_not_found');
    check((await api('GET', '/users/me', { cookie: bia.cookie })).status === 200, "Bia's session goes on");
    const second = await api('DELETE', `/users/me/sessions/${sessionIdOf(ana.cookie)}`, { cookie: ana.cookie });
    log('second', second.status, second.text);
    check(second.status === 400 && second.body.type === '/problems/current_session', '400 current_session');
    check((await api('GET', '/users/me', { cookie: ana.cookie })).status === 200, "Ana's session goes on");
  },

  async 'CA-13'() {
    const ana = await account('ana');
    const b = await signedIn(ana.email, { ua: FIREFOX_ON_MAC });
    const c = await signedIn(ana.email, { ua: SAFARI_ON_IPHONE });
    check((await api('GET', '/users/me/sessions', { cookie: ana.cookie })).body.items.length === 3, 'three sessions before');
    const res = await api('DELETE', '/users/me/sessions', { cookie: ana.cookie });
    check(res.status === 204, `DELETE /users/me/sessions answers 204 (got ${res.status})`);
    const list = await api('GET', '/users/me/sessions', { cookie: ana.cookie });
    log('after', JSON.stringify(list.body.items.map(({ id, current }) => ({ id, current }))));
    check(same(list.body.items.map((i) => i.id), [sessionIdOf(ana.cookie)]), 'only the session of browser A');
    check((await api('GET', '/users/me', { cookie: b })).status === 401 && (await api('GET', '/users/me', { cookie: c })).status === 401,
      'B and C get 401');
  },

  async 'CA-14'() {
    const ana = await account('ana');
    const bia = await account('bia');
    const caio = await account('caio');
    const acme = organization('Acme', [[ana, 'owner'], [bia, 'member']]);
    const solo = organization('Solo', [[ana, 'owner']]);
    organization('Beta', [[ana, 'owner'], [caio, 'owner']]);
    const res = await api('GET', '/users/me/deletion', { cookie: ana.cookie });
    log('GET /users/me/deletion', JSON.stringify(res.body));
    check(same(res.body, {
      blockingOrganizations: [{ id: acme, name: 'Acme' }],
      organizationsToDelete: [{ id: solo, name: 'Solo' }],
    }), 'blockingOrganizations only Acme, organizationsToDelete only Solo');
  },

  async 'CA-15'() {
    const ana = await account('ana');
    const caio = await account('caio');
    const solo = organization('Solo', [[ana, 'owner']]);
    const beta = organization('Beta', [[caio, 'owner'], [ana, 'member']]);
    const soloTask = sql(`INSERT INTO tasks (organization_id, title, created_by) VALUES (${lit(solo)}, 'Tarefa da Solo', ${lit(ana.id)}) RETURNING id`).split('\n')[0];
    const betaTask = sql(`INSERT INTO tasks (organization_id, title, created_by, assignee_id) VALUES (${lit(beta)}, 'Tarefa da Beta', ${lit(ana.id)}, ${lit(ana.id)}) RETURNING id`).split('\n')[0];
    const eva = mailOf('eva');
    invitation(beta, eva, ana);
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } });
    check(res.status === 204, `DELETE /users/me answers 204 (got ${res.status} ${res.text})`);
    check(res.setCookie.some((c) => /^__Host-sid=;/.test(c)), 'the answer clears the cookie');
    check((await api('GET', '/users/me', { cookie: ana.cookie })).status === 401, "Ana's session gets 401");
    check(!organizationExists(solo), 'Solo no longer exists');
    check(sql(`SELECT count(*) FROM tasks WHERE id = ${lit(soloTask)}`) === '0', 'nor its task');
    check(organizationExists(beta), 'Beta goes on');
    const members = await api('GET', `/organizations/${beta}/members`, { cookie: caio.cookie });
    check(same(members.body.items.map((m) => m.userId), [caio.id]), 'without Ana among the members');
    const task = await api('GET', `/organizations/${beta}/tasks/${betaTask}`, { cookie: caio.cookie });
    log('task of Beta', JSON.stringify({ author: task.body.author, assignee: task.body.assignee }));
    check(task.body.author === null && task.body.assignee === null, 'the task without author and without assignee');
    const invitations = await api('GET', `/organizations/${beta}/invitations`, { cookie: caio.cookie });
    log('invitations of Beta', JSON.stringify(invitations.body.items.map(({ email, invitedBy }) => ({ email, invitedBy }))));
    check(invitations.body.items.length === 1 && invitations.body.items[0].email === eva && invitations.body.items[0].invitedBy === null,
      'the invitation to eva pending, with "invitedBy": null');
  },

  async 'CA-16'() {
    const ana = await account('ana');
    const bia = await account('bia');
    const acme = organization('Acme', [[ana, 'owner'], [bia, 'member']]);
    const sessionsBefore = (await api('GET', '/users/me/sessions', { cookie: ana.cookie })).body.items.length;
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } });
    log('answer', res.status, res.text);
    check(res.status === 409 && res.body.type === '/problems/sole_owner', '409 sole_owner');
    check(!('organizations' in res.body) && !('blockingOrganizations' in res.body), 'without the list');
    check(accountExists(ana.email), 'the account stays');
    const sessionsAfter = await api('GET', '/users/me/sessions', { cookie: ana.cookie });
    check(sessionsAfter.status === 200 && sessionsAfter.body.items.length === sessionsBefore, 'the sessions stay');
    const members = await api('GET', `/organizations/${acme}/members`, { cookie: ana.cookie });
    check(same(members.body.items.map(({ userId, role }) => [userId, role]), [[ana.id, 'owner'], [bia.id, 'member']]),
      'Acme stays as it was');
  },

  async 'CA-17'() {
    const ana = await account('ana');
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: 'nao-e-a-senha' } });
    log('answer', res.status, res.text);
    check(res.status === 422 && res.body.type === '/problems/invalid_password', '422 invalid_password');
    check((await api('GET', '/users/me', { cookie: ana.cookie })).status === 200, "Ana's session goes on");
    check((await login(ana.email)).status === 200, 'the account goes on');
  },

  async 'CA-18'() {
    const outcomes = [];
    for (let round = 0; round < 4; round++) {
      const ana = await account(`ana${round}`);
      const bia = await account(`bia${round}`);
      const solo = organization('Solo', [[ana, 'owner']]);
      const token = invitation(solo, bia.email, ana);
      const [deleted, accepted] = await Promise.all([
        api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } }),
        api('POST', '/organizations/invitations/accept', { cookie: bia.cookie, body: { token } }),
      ]);
      log(`round ${round}: deletion ${deleted.status} ${deleted.body?.type ?? ''}, acceptance ${accepted.status} ${accepted.body?.type ?? ''}`);
      const biaInSolo = sql(`SELECT count(*) FROM organization_members m JOIN organizations o ON o.id = m.organization_id WHERE m.user_id = ${lit(bia.id)} AND o.name = 'Solo'`);
      if (accepted.status < 300) {
        check(deleted.status === 409 && deleted.body.type === '/problems/sole_owner', 'the acceptance came first: the deletion answers 409 sole_owner');
        check(organizationExists(solo) && biaInSolo === '1', 'Solo stays, with Bia');
        outcomes.push('acceptance first');
      } else {
        check(deleted.status === 204, 'the deletion came first: 204');
        check(biaInSolo === '0' && !organizationExists(solo), 'Bia is a member of no organization "Solo"');
        outcomes.push('deletion first');
      }
      check(ownerless() === '0', 'no organization with members and without owner');
    }
    log('outcomes:', outcomes.join(', '));
  },

  async 'CA-19'() {
    const ana = await account('ana');
    organization('Solo', [[ana, 'owner']]);
    // Mails of the setup are out of the count: only after the deletion.
    const before = new Set((await mailsOfRun()).map((m) => m.ID));
    const res = await api('DELETE', '/users/me', { cookie: ana.cookie, body: { password: PASSWORD } });
    check(res.status === 204, 'the account is deleted');
    const mail = await until(async () => {
      const all = await mailsTo(ana.email);
      return all.find((m) => m.Subject === 'Sua conta foi excluída');
    }, 'the mail arrives');
    log('subject:', mail.Subject);
    log('text:', mail.Text.trim().replace(/\s+/g, ' '));
    check(mail.To.length === 1 && mail.To[0].Address === ana.email, `to ${ana.email} only`);
    check(mail.Text.includes('Solo') && mail.HTML.includes('Solo'), 'it names "Solo"');
    await sleep(2000);
    const after = (await mailsOfRun()).filter((m) => !before.has(m.ID));
    log('mails of the run after the deletion:', JSON.stringify(after.map((m) => [m.To.map((t) => t.Address), m.Subject])));
    check(after.length === 1, 'no other mailbox receives mail');
  },

  async 'CA-20'() {
    const ana = await account('ana');
    // The same account, through the API whose SMTP is closed.
    const cookie = await signedIn(ana.email, { base: API_NO_MAIL });
    const res = await api('DELETE', '/users/me', { base: API_NO_MAIL, cookie, body: { password: PASSWORD } });
    check(res.status === 204, `with the mail failing, DELETE /users/me answers 204 (got ${res.status})`);
    check((await login(ana.email)).status === 401, 'the login of the account is refused');
    check(!accountExists(ana.email), 'the account is gone from the database');
  },

  async 'CA-21'() {
    const ana = await account('ana', { name: 'Ana Souza' });
    const bia = await account('bia', { name: null });
    const acme = organization('Acme', [[ana, 'owner'], [bia, 'owner']]);
    const eva = mailOf('eva');
    const caio = mailOf('caio');
    check((await api('POST', `/organizations/${acme}/invitations`, { cookie: ana.cookie, body: { email: eva, role: 'member' } })).status === 201, 'Ana invites eva');
    check((await api('POST', `/organizations/${acme}/invitations`, { cookie: bia.cookie, body: { email: caio, role: 'member' } })).status === 201, 'Bia invites caio');
    const [toEva] = await mailsTo(eva);
    const [toCaio] = await mailsTo(caio);
    const line = (m) => m.Text.split('\n').find((l) => l.includes('convidou'))?.trim();
    log('to eva:', line(toEva));
    log('to caio:', line(toCaio));
    check(toEva.Text.includes(`Ana Souza (${ana.email})`) && toEva.HTML.includes(`Ana Souza (${ana.email})`), 'the mail to eva has "Ana Souza (ana@…)"');
    check(toCaio.Text.includes(`${bia.email} convidou`) && !toCaio.Text.includes(`(${bia.email})`) && !/Sem nome/.test(toCaio.Text + toCaio.HTML),
      'the mail to caio has the email of Bia, without "Sem nome"');
  },

  // ── web ──
  async 'CA-22'() {
    const page = await newPage();
    await page.goto('/register');
    check(await field(page, 'Nome da organização').count() === 0, 'the form has no field "Nome da organização"');
    const email = mailOf('ana');
    await field(page, 'Nome').fill('Ana Souza');
    await field(page, 'Email').fill(email);
    await field(page, 'Senha').fill(PASSWORD);
    await main(page).getByRole('button', { name: 'Criar conta' }).click();
    await page.waitForURL('**/account', { timeout: 15_000 });
    check(new URL(page.url()).pathname === '/account', 'the browser goes to /account');
    const switcher = sidebar(page).getByRole('button', { name: /^Organização ativa: / });
    await switcher.waitFor();
    const label = await switcher.getAttribute('aria-label') ?? await switcher.innerText();
    log('switcher:', label);
    check(/Minha organização/.test(label), 'the switcher shows "Minha organização"');
    check(sql(`SELECT name FROM users WHERE email = ${lit(email)}`) === 'Ana Souza', 'the account was created with the name');
  },

  async 'CA-23'() {
    const ana = await account('ana');
    const acme = organization('Acme', [[ana, 'owner']]);
    const eva = mailOf('eva');
    check((await api('POST', `/organizations/${acme}/invitations`, { cookie: ana.cookie, body: { email: eva, role: 'member' } })).status === 201, 'a valid invitation of Acme to eva');
    const [mail] = await mailsTo(eva);
    const link = mail.Text.match(/https?:\/\/\S*token=[\w-]+/)[0];
    const token = new URL(link).searchParams.get('token');
    const page = await newPage();
    await page.goto(`/register?invitation=${token}`);
    await field(page, 'Nome').waitFor();
    check(await field(page, 'Nome').isVisible() && await field(page, 'Senha').isVisible(), 'the form has "Nome" and "Senha"');
    check(await field(page, 'Email').inputValue() === eva && !(await field(page, 'Email').isEditable()), `${eva} fixed`);
    await field(page, 'Senha').fill(PASSWORD);
    await main(page).getByRole('button', { name: 'Criar conta' }).click();
    await until(async () => (await fieldError(page, 'Nome').innerText()) === 'Informe o seu nome', '"Informe o seu nome" in the field');
    log('error of Nome:', await fieldError(page, 'Nome').innerText());
    check(true, 'sending without the name shows "Informe o seu nome" in the field');
    check(!accountExists(eva), 'no account was created');
  },

  async 'CA-24'() {
    const ana = await account('ana', { name: 'Ana Souza', keepOrganization: true });
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/');
    await clickUntilVisible(accountMenu(page), page.getByRole('menu'));
    await page.getByRole('menuitem', { name: 'Conta', exact: true }).click();
    await page.waitForURL('**/account');
    check(new URL(page.url()).pathname === '/account', 'the browser goes to /account');
    const header = accountHeader(page);
    const text = await header.innerText();
    log('header:', text.replace(/\s+/g, ' '));
    check(text.includes('Ana Souza') && text.includes(ana.email), 'the header has "Ana Souza" and the email');
    check((await header.locator('[data-slot="avatar"]').innerText()).trim() === 'AS', 'the avatar "AS"');
    const links = await tabs(page).getByRole('link').allInnerTexts();
    check(same(links, ['Perfil', 'Segurança', 'Zona de perigo']), `the tabs ${links.join(', ')}`);
    check(await tabs(page).getByRole('link', { name: 'Perfil' }).getAttribute('aria-current') === 'page', '"Perfil" marked');
  },

  async 'CA-25'() {
    const ana = await account('ana', { name: null, keepOrganization: true });
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/account');
    check((await accountHeader(page).innerText()).includes('Sem nome'), 'the header starts with "Sem nome"');
    await field(page, 'Nome').fill('Ana Souza');
    await main(page).getByRole('button', { name: 'Salvar' }).filter({ visible: true }).click();
    await visibleText(page, 'Perfil salvo').waitFor({ timeout: 15_000 });
    check(true, 'the tab shows "Perfil salvo"');
    const header = await accountHeader(page).innerText();
    check(header.includes('Ana Souza') && !header.includes('Sem nome'), 'the header shows "Ana Souza"');
    const menu = (await accountMenu(page).textContent()).replace(/\s+/g, ' ');
    log('account menu:', menu);
    check(menu.includes('Ana Souza'), 'the account menu shows "Ana Souza"');
    await page.goto('/');
    const greeting = page.getByRole('heading', { level: 1 });
    await until(async () => (await greeting.innerText()) === 'Olá, Ana!', 'the home says "Olá, Ana!"');
    check(true, 'the home shows "Olá, Ana!"');
  },

  async 'CA-26'() {
    const ana = await account('ana', { name: null, keepOrganization: true, email: `ana.souza.${RUN}@example.com` });
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/account');
    const header = await accountHeader(page).innerText();
    log('header:', header.replace(/\s+/g, ' '));
    check(header.includes('Sem nome') && header.includes(ana.email), 'the header shows "Sem nome" and the email');
    check((await accountHeader(page).locator('[data-slot="avatar"]').innerText()).trim() === 'AN', 'the avatar "AN"');
    const menu = (await accountMenu(page).textContent()).replace(/\s+/g, ' ');
    log('account menu:', menu);
    check(menu.includes('Sem nome') && menu.includes(ana.email), 'the account menu shows "Sem nome" and the email');
    check((await accountMenu(page).locator('[data-slot="avatar"]').innerText()).trim() === 'AN', 'the avatar of the menu "AN"');
    const save = main(page).getByRole('button', { name: 'Salvar' }).filter({ visible: true });
    check(await save.isDisabled(), '"Salvar" disabled while "Nome" does not change');
    await page.goto('/');
    const greeting = page.getByRole('heading', { level: 1 });
    await until(async () => (await greeting.innerText()) === 'Olá!', 'the home says "Olá!"');
    check(true, 'the home shows "Olá!"');
  },

  async 'CA-27'() {
    const owner = await account('ana', { name: 'Ana' });
    const souza = await account('souza', { name: 'Ana Souza' });
    const maria = await account('maria', { name: 'Ana Maria Souza' });
    const bia = await account('bia', { name: null, email: `bia.${RUN}@example.com` });
    const acme = organization('Acme', [[owner, 'owner'], [souza, 'member'], [maria, 'member'], [bia, 'member']]);
    const page = await newPage();
    await webLogin(page, owner.email);
    await page.goto(`/organizations/${acme}/members`);
    const avatarOf = (email) => main(page).locator('tr').filter({ hasText: email, visible: true }).locator('[data-slot="avatar"]');
    await avatarOf(bia.email).waitFor();
    const got = [];
    for (const who of [owner, souza, maria, bia]) got.push((await avatarOf(who.email).innerText()).trim());
    log('avatars of Ana, Ana Souza, Ana Maria Souza and the one without a name:', got.join(' '));
    check(same(got, ['AN', 'AS', 'AS', 'BI']), 'the avatars show "AN", "AS", "AS" and "BI"');
  },

  async 'CA-28'() {
    const ana = await account('ana', { keepOrganization: true });
    const bia = await account('bia', { keepOrganization: true });
    sql(`UPDATE users SET role = 'admin' WHERE id = ${lit(ana.id)}`);
    const pageAna = await newPage();
    await webLogin(pageAna, ana.email);
    await pageAna.goto('/account');
    await accountHeader(pageAna).waitFor();
    check(await accountHeader(pageAna).getByText('Administrador do sistema', { exact: true }).isVisible(), "Ana's page shows the badge \"Administrador do sistema\"");
    const pageBia = await newPage();
    await webLogin(pageBia, bia.email);
    await pageBia.goto('/account');
    await accountHeader(pageBia).waitFor();
    const text = await main(pageBia).innerText();
    check(!/Administrador|Usuário|Papel/.test(text), "Bia's page shows no role");
  },

  async 'CA-29'() {
    const ana = await account('ana', { name: 'Ana Souza' });
    const bia = await account('bia', { name: null });
    const acme = organization('Acme', [[ana, 'owner'], [bia, 'member']]);
    const page = await newPage({ width: 1440 });
    await webLogin(page, ana.email);
    await page.goto(`/organizations/${acme}/members`);
    for (const [who, name] of [[ana, 'Ana Souza'], [bia, 'Sem nome']]) {
      const row = main(page).locator('tr').filter({ hasText: who.email, visible: true });
      await row.waitFor();
      const nameLine = row.locator('[data-slot="person-name"]');
      const emailLine = row.locator('[data-slot="person-email"]');
      const [n, e] = [await nameLine.innerText(), await emailLine.innerText()];
      const [nb, eb] = [await nameLine.boundingBox(), await emailLine.boundingBox()];
      log(`row of ${who.email}: "${n}" over "${e}"`);
      check(n === name && e === who.email && eb.y >= nb.y + nb.height - 1, `the row shows "${name}" with ${who.email} below it`);
    }
  },

  async 'CA-30'() {
    const ana = await account('ana');
    const caio = await account('caio');
    const acme = organization('Acme', [[ana, 'owner'], [caio, 'admin']]);
    const eva = mailOf('eva');
    check((await api('POST', `/organizations/${acme}/invitations`, { cookie: caio.cookie, body: { email: eva, role: 'member' } })).status === 201, 'Caio invites eva');
    check((await api('DELETE', '/users/me', { cookie: caio.cookie, body: { password: PASSWORD } })).status === 204, "Caio's account is deleted");
    const page = await newPage({ width: 1440 });
    await webLogin(page, ana.email);
    await page.goto(`/organizations/${acme}/invitations`);
    const row = main(page).locator('tr').filter({ hasText: eva, visible: true });
    await row.waitFor();
    const cell = (await row.getByRole('cell').nth(2).innerText()).trim();
    log(`"Convidado por" of ${eva}:`, cell);
    check(cell === 'Conta excluída', 'the row shows "Conta excluída" in "Convidado por"');
  },

  async 'CA-31'() {
    const ana = await account('ana', { keepOrganization: true });
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/account/security');
    await field(page, 'Senha atual').fill(PASSWORD);
    await field(page, 'Nova senha').fill(NEW_PASSWORD);
    await field(page, 'Confirmar nova senha').fill(NEW_PASSWORD);
    await main(page).getByRole('button', { name: 'Alterar senha' }).click();
    await visibleText(page, 'Senha alterada').waitFor({ timeout: 15_000 });
    check(true, 'the tab shows "Senha alterada"');
    await page.reload();
    check(new URL(page.url()).pathname === '/account/security', 'Ana goes on with a session');
    check((await login(ana.email, { password: NEW_PASSWORD })).status === 200, 'the new password holds');
  },

  async 'CA-32'() {
    const ana = await account('ana', { keepOrganization: true });
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/account/security');
    await field(page, 'Senha atual').fill('nao-e-a-senha-da-ana');
    await field(page, 'Nova senha').fill(NEW_PASSWORD);
    await field(page, 'Confirmar nova senha').fill(NEW_PASSWORD);
    await main(page).getByRole('button', { name: 'Alterar senha' }).click();
    await until(async () => (await fieldError(page, 'Senha atual').innerText()) === 'Senha atual incorreta', '"Senha atual incorreta"');
    check(true, 'the field "Senha atual" shows "Senha atual incorreta"');
    check(await visibleText(page, 'Senha alterada').count() === 0, 'no notice of success');
  },

  async 'CA-33'() {
    const ana = await account('ana', { keepOrganization: true });
    // The other browser: Chrome on Windows, used 5 minutes ago.
    const other = await signedIn(ana.email, { ua: CHROME_ON_WINDOWS });
    sql(`DELETE FROM sessions WHERE user_id = ${lit(ana.id)} AND id <> ${lit(sessionIdOf(other))}`);
    sql(`UPDATE sessions SET last_active_at = now() - interval '5 minutes' WHERE id = ${lit(sessionIdOf(other))}`);
    // This browser: Firefox on macOS, which the web repeats to the API.
    const page = await newPage({ ua: FIREFOX_ON_MAC });
    await webLogin(page, ana.email);
    await page.goto('/account/security');
    await sessionRows(page).first().waitFor();
    const rows = await sessionRows(page).allInnerTexts();
    log('rows:', JSON.stringify(rows.map((r) => r.replace(/\s+/g, ' '))));
    check(rows.length === 2, 'two rows');
    check(rows[0].includes('Esta sessão') && await sessionRows(page).first().getByRole('button').count() === 0,
      'the first row has the badge "Esta sessão" and no button');
    check(rows[0].includes('Firefox no macOS'), 'this session is the browser that sees it, Firefox no macOS: the web repeats its user agent');
    check(rows[1].includes('Chrome no Windows') && rows[1].includes('há 5 minutos'), 'the second shows "Chrome no Windows" and "há 5 minutos"');
    check(await sessionRows(page).nth(1).getByRole('button', { name: 'Encerrar', exact: true }).isVisible(), 'with the button "Encerrar"');
  },

  async 'CA-34'() {
    const ana = await account('ana', { keepOrganization: true });
    sql(`DELETE FROM sessions WHERE user_id = ${lit(ana.id)}`);
    const other = await signedIn(ana.email, { ua: CHROME_ON_WINDOWS });
    const page = await newPage({ ua: FIREFOX_ON_MAC });
    await webLogin(page, ana.email);
    await page.goto('/account/security');
    const row = sessionRows(page).filter({ hasText: 'Chrome no Windows' });
    const dialog = page.getByRole('alertdialog', { name: 'Encerrar a sessão do Chrome no Windows?' });
    await clickUntilVisible(row.getByRole('button', { name: 'Encerrar', exact: true }), dialog);
    check(true, 'the dialog "Encerrar a sessão do Chrome no Windows?" opens');
    await dialog.getByRole('button', { name: 'Encerrar sessão' }).click();
    await visibleText(page, 'Sessão encerrada').waitFor({ timeout: 15_000 });
    check(true, 'the tab shows "Sessão encerrada"');
    await until(async () => (await sessionRows(page).count()) === 1, 'one row left');
    check((await sessionRows(page).first().innerText()).includes('Esta sessão'), 'only the row "Esta sessão"');
    check(await main(page).getByRole('button', { name: 'Encerrar as outras', exact: true }).count() === 0, 'without "Encerrar as outras"');
    check((await api('GET', '/users/me', { cookie: other })).status === 401, 'the session ended gets 401 at the API');
  },

  async 'CA-35'() {
    const ana = await account('ana', { keepOrganization: true });
    sql(`DELETE FROM sessions WHERE user_id = ${lit(ana.id)}`);
    const others = [await signedIn(ana.email, { ua: CHROME_ON_WINDOWS }), await signedIn(ana.email, { ua: SAFARI_ON_IPHONE })];
    const page = await newPage({ ua: FIREFOX_ON_MAC });
    await webLogin(page, ana.email);
    await page.goto('/account/security');
    await until(async () => (await sessionRows(page).count()) === 3, 'three rows');
    const dialog = page.getByRole('alertdialog', { name: 'Encerrar as outras sessões?' });
    await clickUntilVisible(main(page).getByRole('button', { name: 'Encerrar as outras', exact: true }), dialog);
    check(true, 'the dialog "Encerrar as outras sessões?" opens');
    await dialog.getByRole('button', { name: 'Encerrar as outras' }).click();
    await visibleText(page, 'Outras sessões encerradas').waitFor({ timeout: 15_000 });
    check(true, 'the tab shows "Outras sessões encerradas"');
    await until(async () => (await sessionRows(page).count()) === 1, 'one row left');
    check((await sessionRows(page).first().innerText()).includes('Esta sessão'), 'only the row "Esta sessão"');
    for (const cookie of others) check((await api('GET', '/users/me', { cookie })).status === 401, 'another session gets 401 at the API');
  },

  async 'CA-36'() {
    const ana = await account('ana');
    const bia = await account('bia');
    const acme = organization('Acme', [[ana, 'owner'], [bia, 'member']]);
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/account/danger');
    await dangerCard(page).waitFor();
    const text = await dangerCard(page).innerText();
    check(text.includes(SOLE_OWNER), 'the card shows the alert of the only owner');
    const link = dangerCard(page).getByRole('link', { name: 'Acme' });
    check(await link.getAttribute('href') === `/organizations/${acme}/danger`, `the link "Acme" leads to /organizations/${acme}/danger`);
    check(await dangerCard(page).getByRole('button', { name: 'Excluir conta' }).isDisabled(), '"Excluir conta" disabled');
  },

  async 'CA-37'() {
    const ana = await account('ana');
    const solo = organization('Solo', [[ana, 'owner']]);
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/account/danger');
    const dialog = page.getByRole('dialog', { name: 'Excluir a sua conta?' });
    await clickUntilVisible(dangerCard(page).getByRole('button', { name: 'Excluir conta' }), dialog);
    const text = await dialog.innerText();
    check(text.includes(TO_DELETE) && (await dialog.getByRole('listitem').allInnerTexts()).includes('Solo'), 'the dialog shows "Solo" among the organizations deleted along');
    await dialog.getByLabel('Senha', { exact: true }).fill(PASSWORD);
    await dialog.getByRole('button', { name: 'Excluir conta' }).click();
    await page.waitForURL('**/login?notice=account-deleted', { timeout: 15_000 });
    check(true, `the browser goes to ${new URL(page.url()).pathname}${new URL(page.url()).search}`);
    await visibleText(page, 'Sua conta foi excluída').waitFor();
    check(true, 'with the notice "Sua conta foi excluída"');
    await page.goto('/account');
    await page.waitForURL(/\/login/);
    check(new URL(page.url()).pathname === '/login', 'opening /account leads to the login');
    check(!accountExists(ana.email) && !organizationExists(solo), 'the account and Solo are gone from the database');
    const mail = await until(async () => (await mailsTo(ana.email)).find((m) => m.Subject === 'Sua conta foi excluída'), 'the mail');
    check(mail.Text.includes('Solo'), 'Mailpit has "Sua conta foi excluída", with "Solo"');
  },

  async 'CA-38'() {
    const ana = await account('ana', { keepOrganization: false });
    const page = await newPage();
    await webLogin(page, ana.email);
    await page.goto('/account/danger');
    const dialog = page.getByRole('dialog', { name: 'Excluir a sua conta?' });
    await clickUntilVisible(dangerCard(page).getByRole('button', { name: 'Excluir conta' }), dialog);
    await dialog.getByLabel('Senha', { exact: true }).fill('nao-e-a-senha-da-ana');
    await dialog.getByRole('button', { name: 'Excluir conta' }).click();
    await until(async () => (await fieldError(page, 'Senha').innerText()) === 'Senha incorreta', '"Senha incorreta"');
    check(await dialog.isVisible(), 'the dialog stays open, with "Senha incorreta"');
    check(accountExists(ana.email), 'the account stays');
    await page.reload();
    check(new URL(page.url()).pathname === '/account/danger', 'Ana goes on with a session');
  },

  async 'CA-39'() {
    const ana = await account('ana', { keepOrganization: true });
    sql(`DELETE FROM sessions WHERE user_id = ${lit(ana.id)}`);
    await signedIn(ana.email, { ua: CHROME_ON_WINDOWS });
    const page = await newPage({ javaScriptEnabled: false, ua: FIREFOX_ON_MAC });
    await webLogin(page, ana.email);
    await page.goto('/account/security');
    for (const label of ['Senha atual', 'Nova senha', 'Confirmar nova senha']) {
      check(await field(page, label).isVisible(), `the field "${label}"`);
    }
    check(await main(page).getByRole('button', { name: 'Alterar senha' }).isEnabled(), 'the button "Alterar senha"');
    const rows = await sessionRows(page).allInnerTexts();
    log('rows:', JSON.stringify(rows.map((r) => r.replace(/\s+/g, ' '))));
    check(rows.length === 2 && rows[0].includes('Esta sessão') && rows[1].includes('Chrome no Windows'), 'the list with the two sessions');
    check(await visibleText(page, NO_SCRIPT).isVisible(), `"${NO_SCRIPT}"`);
  },

  async 'CA-40'() {
    const ana = await account('ana');
    const bia = await account('bia');
    const acme = organization('Acme', [[ana, 'owner'], [bia, 'owner']]);
    await signedIn(ana.email, { ua: CHROME_ON_WINDOWS });
    const eva = mailOf('eva');
    check((await api('POST', `/organizations/${acme}/invitations`, { cookie: ana.cookie, body: { email: eva, role: 'member' } })).status === 201, 'an invitation to eva');
    const [mail] = await mailsTo(eva);
    const token = new URL(mail.Text.match(/https?:\/\/\S*token=[\w-]+/)[0]).searchParams.get('token');
    const expectClean = async (page, what) => {
      const found = await violations(page);
      check(found.length === 0, `${what}: no violation${found.length ? ` (${found.map((v) => v.id).join(', ')})` : ''}`);
    };
    for (const theme of ['light', 'dark']) {
      for (const width of [1440, 390]) {
        const anon = await newPage({ width, theme });
        await anon.goto('/register');
        await field(anon, 'Nome').waitFor();
        await expectClean(anon, `${theme} ${width} /register`);
        await anon.goto(`/register?invitation=${token}`);
        await field(anon, 'Nome').waitFor();
        await expectClean(anon, `${theme} ${width} /register?invitation=`);
        await anon.context().close();
      }
      const page = await newPage({ width: 1440, theme, ua: FIREFOX_ON_MAC });
      await webLogin(page, ana.email);
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/account');
        await field(page, 'Nome').waitFor();
        await expectClean(page, `${theme} ${width} /account`);
        await page.goto('/account/security');
        await sessionRows(page).first().waitFor();
        await expectClean(page, `${theme} ${width} /account/security`);
        for (const [trigger, name] of [
          [sessionRows(page).filter({ hasText: 'Chrome no Windows' }).first().getByRole('button', { name: 'Encerrar', exact: true }), 'Encerrar a sessão do Chrome no Windows?'],
          [main(page).getByRole('button', { name: 'Encerrar as outras', exact: true }), 'Encerrar as outras sessões?'],
        ]) {
          const dialog = page.getByRole('alertdialog', { name });
          await clickUntilVisible(trigger, dialog);
          await expectClean(page, `${theme} ${width} dialog "${name}"`);
          await page.keyboard.press('Escape');
          await dialog.waitFor({ state: 'hidden' });
        }
        await page.goto('/account/danger');
        await dangerCard(page).waitFor();
        await expectClean(page, `${theme} ${width} /account/danger`);
        const dialog = page.getByRole('dialog', { name: 'Excluir a sua conta?' });
        await clickUntilVisible(dangerCard(page).getByRole('button', { name: 'Excluir conta' }), dialog);
        await expectClean(page, `${theme} ${width} dialog "Excluir a sua conta?"`);
        await page.keyboard.press('Escape');
      }
      await page.context().close();
    }
  },
};

// ── main ──────────────────────────────────────────────────────────────────
const run = scenarios[scenario];
if (!run) {
  console.error(`unknown scenario ${scenario}`);
  process.exit(2);
}
log(`${scenario} against the real stack (API ${API}, web ${WEB}), run ${RUN}`);
try {
  await run();
  log(`${scenario}: every check holds`);
  process.exitCode = 0;
} catch (error) {
  console.error(error instanceof CheckFailed ? `FAIL: ${error.message}` : error);
  process.exitCode = 1;
} finally {
  await browser?.close();
}
