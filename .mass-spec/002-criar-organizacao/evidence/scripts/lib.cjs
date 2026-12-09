// Black-box helpers of the integration verification of 002-criar-organizacao:
// the compiled API (API_URL, default http://localhost:4960), the production
// web (WEB_URL, default http://localhost:3960), both on the PostgreSQL and
// Mailpit of docker compose. Run from the repository root with
// NODE_PATH=apps/web/node_modules, so `@playwright/test` resolves.
const { execFileSync } = require('node:child_process');

const API = `${process.env.API_URL ?? 'http://localhost:4960'}/api/v1`;
const WEB = process.env.WEB_URL ?? 'http://localhost:3960';
const MAILPIT = process.env.MAILPIT_URL ?? 'http://localhost:8025';
const RUN = `int${Date.now()}`;
const PASSWORD = 'correct horse battery staple';

function check(ok, message) {
  if (!ok) throw new Error(`FALHOU: ${message}`);
}

async function req(method, path, body, cookie) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
}

function expectStatus(answer, status, what) {
  check(answer.status === status, `${what}: ${answer.status}, esperado ${status}: ${JSON.stringify(answer.body)}`);
  return answer;
}

const show = (answer) => `${answer.status} ${answer.headers.get('content-type')} ${JSON.stringify(answer.body)}`;

async function mailToken(to, path) {
  for (let i = 0; i < 40; i++) {
    const { messages } = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json();
    if (messages.length) {
      const { Text } = await (await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)).json();
      const match = Text.match(new RegExp(`${path}\\?token=([A-Za-z0-9_.~-]+)`));
      if (match) return match[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`FALHOU: nenhum email de ${path} para ${to}`);
}

const emailOf = (name) => `${name}-${RUN}@example.com`;

/** Signs up `name`-<run>@example.com with its organization; verified unless asked. */
async function signUp(name, organizationName, { verified = true } = {}) {
  const email = emailOf(name);
  expectStatus(await req('POST', '/auth/register', { email, password: PASSWORD, organizationName }), 201, `cadastro de ${email}`);
  if (verified) {
    const token = await mailToken(email, 'verify-email');
    expectStatus(await req('POST', '/auth/email/verify', { token }), 200, `verificação de ${email}`);
  }
  return email;
}

async function login(email) {
  const answer = expectStatus(await req('POST', '/auth/login', { email, password: PASSWORD }), 200, `login de ${email}`);
  return answer.headers.get('set-cookie').split(';')[0];
}

async function organizationsOf(cookie) {
  return expectStatus(await req('GET', '/organizations', undefined, cookie), 200, 'GET /organizations').body.items;
}

/**
 * `bia`-<run> signed up from an invitation of an organization of `inviter`,
 * then out of it: her session cookie and the id of that organization.
 */
async function invitedAndLeft(name, inviterCookie, organizationId) {
  const email = emailOf(name);
  expectStatus(
    await req('POST', `/organizations/${organizationId}/invitations`, { email, role: 'member' }, inviterCookie),
    201,
    `convite de ${email}`,
  );
  const invitationToken = await mailToken(email, 'accept-invitation');
  expectStatus(await req('POST', '/auth/register', { email, password: PASSWORD, invitationToken }), 201, `cadastro a convite de ${email}`);
  const cookie = await login(email);
  const joined = await organizationsOf(cookie);
  check(joined.length === 1 && joined[0].id === organizationId, `${email} deveria ser membro só da organização do convite: ${JSON.stringify(joined)}`);
  expectStatus(await req('DELETE', `/organizations/${organizationId}/membership`, undefined, cookie), 204, `saída de ${email}`);
  return { email, cookie };
}

/** How many organizations the database has, straight from PostgreSQL. */
function countOrganizations() {
  return Number(
    execFileSync('docker', ['exec', 'template-nest-ai-postgres-1', 'psql', '-U', 'app', '-d', 'app', '-tAc', 'select count(*) from organizations'])
      .toString()
      .trim(),
  );
}

/** A browser page signed in on the web as `email`, through the login form. */
async function webSignIn(email) {
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL: WEB });
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL((url) => url.pathname !== '/login');
  return { browser, page };
}

const main = (page) => page.getByRole('main');

/** Runs `scenario`, exiting 0 only when it gets to the end. */
function run(scenario) {
  scenario().then(
    () => process.exit(0),
    (error) => {
      console.error(error.stack ?? error.message);
      process.exit(1);
    },
  );
}

module.exports = {
  API,
  WEB,
  check,
  countOrganizations,
  emailOf,
  expectStatus,
  invitedAndLeft,
  login,
  main,
  organizationsOf,
  req,
  run,
  show,
  signUp,
  webSignIn,
};
