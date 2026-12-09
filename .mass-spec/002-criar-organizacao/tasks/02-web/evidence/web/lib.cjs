// Helpers for the evidence of 02-web against the real stack: the API
// (API_URL, default http://localhost:4952), the web built in production
// mode (WEB_URL, default http://localhost:3952) and the local Mailpit.
// Run with NODE_PATH=apps/web/node_modules, so `@playwright/test` resolves.
const { chromium } = require('@playwright/test');

const API = `${process.env.API_URL ?? 'http://localhost:4952'}/api/v1`;
const WEB = process.env.WEB_URL ?? 'http://localhost:3952';
const MAILPIT = process.env.MAILPIT_URL ?? 'http://localhost:8025';
const RUN = `${Date.now()}`;
const PASSWORD = 'correct horse battery staple';

const fail = (message) => {
  throw new Error(`FALHOU: ${message}`);
};
const check = (ok, message) => ok || fail(message);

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
  return {
    status: res.status,
    headers: res.headers,
    body: text ? JSON.parse(text) : null,
  };
}
const expectStatus = (answer, status, what) =>
  check(
    answer.status === status,
    `${what}: status ${answer.status}, esperado ${status} ${JSON.stringify(answer.body)}`,
  );

async function mailToken(to, path) {
  for (let i = 0; i < 30; i++) {
    const { messages } = await (
      await fetch(`${MAILPIT}/api/v1/search?query=to:${encodeURIComponent(to)}`)
    ).json();
    if (messages.length) {
      const { Text } = await (
        await fetch(`${MAILPIT}/api/v1/message/${messages[0].ID}`)
      ).json();
      return Text.match(new RegExp(`${path}\\?token=([A-Za-z0-9_.~-]+)`))[1];
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  fail(`nenhum email para ${to}`);
}

const emailOf = (name) => `${name}-${RUN}@example.com`;

/** Registers NAME-<run>@example.com owning `organization`; verified if asked. */
async function registerOwner(name, organization, { verified = true } = {}) {
  const email = emailOf(name);
  expectStatus(
    await req('POST', '/auth/register', {
      email,
      password: PASSWORD,
      organizationName: organization,
    }),
    201,
    `cadastro de ${email}`,
  );
  if (verified) {
    expectStatus(
      await req('POST', '/auth/email/verify', {
        token: await mailToken(email, 'verify-email'),
      }),
      200,
      `verificação de ${email}`,
    );
  }
  return email;
}

async function login(email) {
  const answer = await req('POST', '/auth/login', { email, password: PASSWORD });
  expectStatus(answer, 200, `login de ${email}`);
  return answer.headers.get('set-cookie').split(';')[0];
}

/** A browser page signed in on the web as `email`, through its login form. */
async function webSignIn(email) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ baseURL: WEB });
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByRole('banner').getByText(email).waitFor();
  return { browser, page };
}

const createButton = (page) =>
  page.getByRole('main').getByRole('button', { name: 'Criar organização' });
const formAlert = (page) =>
  page.locator('form [data-slot="alert"]').filter({ visible: true });

async function organizationsOf(cookie) {
  const answer = await req('GET', '/organizations', undefined, cookie);
  expectStatus(answer, 200, 'GET /organizations');
  return answer.body.items;
}

/** Runs `scenario`, printing OK or the failure, exiting 0 only on success. */
function run(scenario) {
  scenario().then(
    () => process.exit(0),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );
}

module.exports = {
  API,
  WEB,
  PASSWORD,
  check,
  createButton,
  emailOf,
  expectStatus,
  formAlert,
  login,
  mailToken,
  organizationsOf,
  registerOwner,
  req,
  run,
  webSignIn,
};
