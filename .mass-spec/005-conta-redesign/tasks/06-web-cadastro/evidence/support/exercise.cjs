// Exercises CA-22 and CA-23 on the real stack: the web standalone build
// against the NestJS API and a throwaway PostgreSQL and Mailpit.
const { createRequire } = require('node:module');
const req = createRequire('/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/06-web-cadastro/apps/web/package.json');
const { chromium } = req('@playwright/test');
const WEB = 'http://localhost:3936';
const API = 'http://localhost:4936/api/v1';
const MAIL = 'http://localhost:8036/api/v1';
const OUT = '/tmp/claude-1000/s/933086915631/scratchpad/v06';
const scenario = process.argv[2];
const stamp = Date.now();
const assert = (ok, what) => { if (!ok) { console.error('FAIL: ' + what); process.exit(1); } console.log('ok: ' + what); };

async function lastLink(to, kind) {
  for (let i = 0; i < 40; i++) {
    const list = await (await fetch(`${MAIL}/search?query=${encodeURIComponent('to:' + to)}`)).json();
    if (list.messages?.length) {
      const msg = await (await fetch(`${MAIL}/message/${list.messages[0].ID}`)).json();
      const m = msg.Text.match(new RegExp(`(http\\S*${kind}\\S*token=[^\\s>)"]+)`));
      if (m) return m[1];
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('no email to ' + to);
}
const cookieOf = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
const post = (path, body, cookie) => fetch(API + path, { method: 'POST', headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  if (scenario === 'CA-22') {
    const email = `ana-${stamp}@example.com`;
    await page.goto(WEB + '/register');
    assert(await page.getByLabel('Nome da organização').count() === 0, 'no "Nome da organização" field on /register');
    const labels = await page.locator('form label').allInnerTexts();
    console.log('labels, in order: ' + JSON.stringify(labels));
    assert(JSON.stringify(labels) === JSON.stringify(['Nome', 'Email', 'Senha']), 'fields are Nome, Email, Senha, in this order');
    await page.getByLabel('Nome', { exact: true }).fill('Ana Souza');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Senha', { exact: true }).fill('correct horse battery');
    await page.getByRole('main').getByRole('button', { name: 'Criar conta' }).click();
    await page.waitForURL(WEB + '/account');
    assert(new URL(page.url()).pathname === '/account', 'browser at /account');
    const sw = page.getByRole('button', { name: /^Organização ativa:/ }).first();
    const name = await sw.getAttribute('aria-label') ?? await sw.innerText();
    console.log('switcher: ' + name);
    assert(/Minha organização/.test(name), 'switcher shows "Minha organização"');
    await page.screenshot({ path: `${OUT}/CA-22-account.png` });
    // The database of the API: the account and the organizations it is a member of.
    const { execFileSync } = require('node:child_process');
    const sql = `SELECT u.name || ' | ' || o.name || ' | ' || m.role FROM users u JOIN organization_members m ON m.user_id = u.id JOIN organizations o ON o.id = m.organization_id WHERE u.email = '${email}'`;
    const rows = execFileSync('docker', ['exec', 'verify-06-web-cadastro-pg', 'psql', '-U', 'app', '-d', 'app', '-tA', '-c', sql]).toString().trim().split('\n');
    console.log('database (name | organization | role): ' + JSON.stringify(rows));
    assert(JSON.stringify(rows) === JSON.stringify(['Ana Souza | Minha organização | owner']), 'account "Ana Souza", owner of one organization, "Minha organização"');
  } else {
    // Owner of Acme, email verified, invites eva.
    const owner = `owner-${stamp}@example.com`;
    const eva = `eva-${stamp}@example.com`;
    let r = await post('/auth/register', { name: 'Dona Acme', email: owner, password: 'correct horse battery', organizationName: 'Acme' });
    assert(r.status === 201, 'owner of Acme signed up');
    const verify = new URL(await lastLink(owner, 'verify-email')).searchParams.get('token');
    r = await post('/auth/email/verify', { token: verify });
    assert(r.ok, 'owner email verified');
    r = await post('/auth/login', { email: owner, password: 'correct horse battery' });
    const cookie = cookieOf(r);
    const orgs = await (await fetch(API + '/organizations', { headers: { cookie } })).json();
    const acme = (orgs.items ?? orgs.data ?? orgs).find((o) => o.name === 'Acme');
    r = await post(`/organizations/${acme.id}/invitations`, { email: eva, role: 'member' }, cookie);
    assert(r.status === 201, `invitation of Acme to ${eva}`);
    const token = new URL(await lastLink(eva, 'accept-invitation')).searchParams.get('token');
    const registerCalls = [];
    page.on('request', (q) => { if (q.method() === 'POST' && q.url().includes('/register')) registerCalls.push(q.url()); });
    await page.goto(`${WEB}/register?invitation=${encodeURIComponent(token)}`);
    const labels = await page.locator('form label').allInnerTexts();
    console.log('labels, in order: ' + JSON.stringify(labels));
    assert(JSON.stringify(labels) === JSON.stringify(['Nome', 'Email', 'Senha']), 'fields Nome, Email (of the invitation), Senha');
    const emailField = page.getByLabel('Email', { exact: true });
    assert(await emailField.inputValue() === eva, `email fixed to ${eva}`);
    assert(!(await emailField.isEditable()), 'email not editable');
    await page.getByLabel('Senha', { exact: true }).fill('correct horse battery');
    await page.getByRole('main').getByRole('button', { name: 'Criar conta' }).click();
    const error = page.locator('[data-slot="field-error"]').first();
    await error.waitFor();
    console.log('field error: ' + (await error.innerText()));
    assert((await error.innerText()) === 'Informe o seu nome', '"Informe o seu nome" shown');
    assert(await page.getByLabel('Nome', { exact: true }).getAttribute('aria-invalid') === 'true', 'field Nome marked invalid');
    await page.screenshot({ path: `${OUT}/CA-23-invitation.png` });
    r = await post('/auth/login', { email: eva, password: 'correct horse battery' });
    assert(r.status === 401, 'no account for eva (login 401)');
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
