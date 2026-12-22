// Exercises CA-55, CA-59 and CA-63 of the spec 007-layout-moderno against
// the REAL stack: the NestJS API of the build on :4950 (TRUST_PROXY=loopback,
// the database `verify007` of the PostgreSQL of `docker compose`, its
// Mailpit), and the production build of the web (standalone) on :3950,
// whose API_URL is :4950. The links of the emails point at :3950.
//
// Usage: node exercise.mjs CA-NN
//
// Each run makes its own account, with a tag of the run in the email,
// through the web form of the sign-up, and runs the "Quando" and the
// "Então" through the browser, Mailpit and the database. No state is kept
// in this folder. Exits 0 only when every check of the scenario holds.
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const REPO = '/home/ubuntu/projects/pessoal/template-nest-ai';
const require = createRequire(join(REPO, 'apps/web/package.json'));
const { chromium } = require('@playwright/test');

const WEB = 'http://localhost:3950';
const MAILPIT = 'http://localhost:8025/api/v1';
const DATABASE = 'verify007';
const PASSWORD = 'senha-forte-do-teste-123';

const scenario = process.argv[2];
const RUN = `${Date.now().toString(36)}${randomBytes(2).toString('hex')}`;
const mailOf = (who, domain = 'example.com') => `${who}.${RUN}@${domain}`;

class CheckFailed extends Error {}
function check(condition, message) {
  if (!condition) throw new CheckFailed(message);
  console.log(`ok: ${message}`);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let ipCount = 0;
const nextIp = () => {
  ipCount += 1;
  return `198.19.${(process.pid + ipCount) % 250}.${(ipCount * 7) % 250}`;
};

function sql(query) {
  return execFileSync(
    'docker',
    ['exec', '-i', 'template-nest-ai-postgres-1', 'psql', '-U', 'app', '-d', DATABASE,
      '-At', '-F', '|', '-v', 'ON_ERROR_STOP=1', '-c', query],
    { encoding: 'utf8' },
  ).trim();
}
const lit = (s) => `'${String(s).replaceAll("'", "''")}'`;

async function mailsTo(email, { wait = 20_000 } = {}) {
  const deadline = Date.now() + wait;
  for (;;) {
    const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const { messages = [] } = await res.json();
    if (messages.length || Date.now() > deadline) {
      return Promise.all(messages.map(async (m) => (await fetch(`${MAILPIT}/message/${m.ID}`)).json()));
    }
    await sleep(500);
  }
}

let browser;
async function newPage({ width = 1440 } = {}) {
  browser ??= await chromium.launch();
  const context = await browser.newContext({
    baseURL: WEB,
    viewport: { width, height: 900 },
    extraHTTPHeaders: { 'X-Forwarded-For': nextIp() },
  });
  return context.newPage();
}
const main = (page) => page.getByRole('main');
const field = (page, label) =>
  page.getByLabel(label, { exact: true }).and(page.locator(':not(section)')).filter({ visible: true });

async function until(fn, message, timeout = 15_000) {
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

/** Signs up through the web form, which signs in. The account's row. */
async function signUp(page, who) {
  const email = mailOf(who);
  await page.goto('/register');
  await field(page, 'Nome').fill(`Conta ${who}`);
  await field(page, 'Email').fill(email);
  await field(page, 'Senha').fill(PASSWORD);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/register'), { timeout: 20_000 });
  const [id, verified] = sql(`SELECT id, email_verified FROM users WHERE email = ${lit(email)}`).split('|');
  const organization = sql(
    `SELECT o.id, o.name, m.role FROM organizations o JOIN organization_members m ON m.organization_id = o.id WHERE m.user_id = ${lit(id)}`,
  ).split('|');
  return { id, email, verified, organization: { id: organization[0], name: organization[1], role: organization[2] } };
}

/** An owner of "Minha organização", email verified in the database, signed in. */
async function verifiedOwner(page, who) {
  const account = await signUp(page, who);
  sql(`UPDATE users SET email_verified = true WHERE id = ${lit(account.id)}`);
  return account;
}

const scenarios = {
  async 'CA-55'() {
    const page = await newPage();
    const account = await signUp(page, 'ana');
    check(account.verified === 'f', `the account ${account.email} starts with the email not verified`);
    check(account.organization.name === 'Minha organização' && account.organization.role === 'owner',
      `it is the owner of "Minha organização" (got ${JSON.stringify(account.organization)})`);

    const [mail] = await mailsTo(account.email);
    check(Boolean(mail), 'Mailpit has the verification email');
    const link = (mail.Text ?? mail.HTML).match(/https?:\/\/\S+\/verify-email\?token=[\w-]+/)?.[0];
    check(Boolean(link), `the email has the link of the verification: ${link}`);
    check(link.startsWith(WEB), 'the link opens the web of the build');

    await page.goto(link);
    await page.getByRole('button', { name: 'Confirmar email' }).click();

    await until(() => new URL(page.url()).pathname === '/getting-started', 'the browser goes to /getting-started');
    const url = new URL(page.url());
    check(url.search === '?step=organization', `the URL is /getting-started?step=organization (got ${url.pathname}${url.search})`);
    await field(page, 'Nome da organização').waitFor();
    const value = await field(page, 'Nome da organização').inputValue();
    check(value === 'Minha organização', `the field "Nome da organização" comes with "Minha organização" (got "${value}")`);
    const current = await page.locator('[aria-current="step"]').innerText();
    check(/Organização/.test(current), `the current step of the trail is Organização (got "${current}")`);
    const h1 = await main(page).getByRole('heading', { level: 1 }).innerText();
    check(h1 === 'Organização', `the heading is "Organização" (got "${h1}")`);
    check(sql(`SELECT email_verified FROM users WHERE id = ${lit(account.id)}`) === 't', 'the database has the email verified');
  },

  async 'CA-59'() {
    const page = await newPage();
    const account = await verifiedOwner(page, 'bia');
    const bruno = mailOf('bruno', 'acme.com.br');
    const carla = mailOf('carla', 'acme.com.br');

    await page.goto('/getting-started?step=invitations');
    await field(page, 'Emails').fill(`${bruno}, ${carla}`);
    // Membro, chosen in the list: the role is offered, not only the default.
    await until(async () => {
      await field(page, 'Papel').click();
      await page.getByRole('listbox').waitFor({ timeout: 1_000 });
      return true;
    }, 'the list of the roles opens');
    const roles = await page.getByRole('listbox').getByRole('option').allInnerTexts();
    console.log(`the roles offered: ${roles.join(', ')}`);
    await page.getByRole('option', { name: 'Membro', exact: true }).click();
    await main(page).getByRole('button', { name: 'Enviar convites', exact: true }).click();

    await until(() => new URL(page.url()).search === '?step=task', 'the browser goes to the step Primeira tarefa', 45_000);
    const h1 = await main(page).getByRole('heading', { level: 1 }).innerText();
    check(h1 === 'Primeira tarefa', `the step Primeira tarefa shows (got "${h1}")`);
    const rows = sql(
      `SELECT email, role FROM organization_invitations WHERE organization_id = ${lit(account.organization.id)} AND expires_at > now() ORDER BY email`,
    ).split('\n').filter(Boolean);
    check(JSON.stringify(rows) === JSON.stringify([`${bruno}|member`, `${carla}|member`]),
      `the database has two pending invitations, as member: ${JSON.stringify(rows)}`);
    for (const to of [bruno, carla]) {
      const mails = await mailsTo(to);
      check(mails.length === 1 && /accept-invitation\?token=/.test(mails[0].Text ?? mails[0].HTML),
        `Mailpit has the invitation email to ${to}`);
    }
  },

  async 'CA-63'() {
    const page = await newPage();
    const account = await verifiedOwner(page, 'caio');
    const title = 'Revisar o contrato do fornecedor';

    await page.goto('/getting-started?step=task');
    await field(page, 'Título').fill(title);
    await main(page).getByRole('button', { name: 'Criar tarefa', exact: true }).click();

    await until(() => /^\/tasks\/[0-9a-f-]{36}$/.test(new URL(page.url()).pathname), 'the browser opens the page of the task');
    const [taskId, organizationId] = sql(
      `SELECT id, organization_id FROM tasks WHERE title = ${lit(title)} AND organization_id = ${lit(account.organization.id)}`,
    ).split('|');
    check(organizationId === account.organization.id, `the database has the task in the active organization ${organizationId}`);
    check(new URL(page.url()).pathname === `/tasks/${taskId}`, `the page of the task opens: ${new URL(page.url()).pathname}`);
    const toast = page.locator('[data-sonner-toast]').filter({ hasText: `Tarefa ${title} criada` });
    await toast.waitFor({ timeout: 10_000 });
    const status = await toast.getByRole('status').innerText();
    check(status === `Tarefa ${title} criada`, `the notice shows in a toast, role="status": "${status}"`);
    await until(() => !new URL(page.url()).search.includes('notice'), 'the notice leaves the URL');
    check(true, `the URL is now ${new URL(page.url()).pathname}${new URL(page.url()).search}`);
    const h1 = await main(page).getByRole('heading', { level: 1 }).innerText();
    check(h1 === title, `the page shows the task "${h1}"`);
  },
};

try {
  if (!scenarios[scenario]) throw new Error(`unknown scenario ${scenario}`);
  console.log(`run ${RUN}: ${scenario} against ${WEB}`);
  await scenarios[scenario]();
  console.log(`${scenario}: every check holds`);
  await browser?.close();
  process.exit(0);
} catch (error) {
  console.error(`${scenario} FAILED: ${error.message}`);
  await browser?.close();
  process.exit(1);
}
