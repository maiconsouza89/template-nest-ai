// Exercises CA-29 and CA-30 against the running web (3927) and fake API (4927),
// outside the e2e suite: drives the fake API, signs ana in, opens the pages,
// prints the rows and takes screenshots.
import { createRequire } from 'node:module';

const WEB = 'http://localhost:3927';
const FAKE = 'http://127.0.0.1:4927';
const ACME = '0198c0de-0000-7000-8000-000000000010';
const OUT = process.argv[2];
const scenario = process.argv[3]; // 'CA-29' | 'CA-30'

const require = createRequire(
  '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/005-conta-redesign/07-web-pessoas/apps/web/package.json',
);
const { chromium } = require('@playwright/test');

async function fake(path, method, body) {
  const response = await fetch(`${FAKE}${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status}`);
  return response;
}

await fake('/__auth', 'DELETE');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
async function signIn() {
  await page.goto(`${WEB}/login`);
  await page.getByLabel('Email').fill('ana@example.com');
  await page.getByLabel('Senha').fill('senha-da-ana-123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

let ok = true;
const check = (what, actual, expected) => {
  const pass = actual === expected;
  ok &&= pass;
  console.log(`${pass ? 'OK  ' : 'FAIL'} ${what}: ${JSON.stringify(actual)}${pass ? '' : ` (expected ${JSON.stringify(expected)})`}`);
};

if (scenario === 'CA-29') {
  await fake('/__accounts', 'PATCH', { email: 'ana@example.com', name: 'Ana Souza' });
  await fake(`/__organizations/${ACME}/members`, 'POST', { email: 'bia@example.com', role: 'member' });
  await signIn();
  await page.goto(`${WEB}/organizations/${ACME}/members`);
  const row = (email) => page.locator('main table tbody tr').filter({ hasText: email });
  await row('bia@example.com').waitFor();
  for (const [email, initials, name] of [
    ['ana@example.com', 'AS', 'Ana Souza'],
    ['bia@example.com', 'BI', 'Sem nome'],
  ]) {
    const r = row(email);
    const nameLine = r.locator('[data-slot="person-name"]');
    const emailLine = r.locator('[data-slot="person-email"]');
    check(`${email} avatar`, await r.locator('[data-slot="avatar"]').textContent(), initials);
    check(`${email} name line`, await nameLine.textContent(), name);
    check(`${email} email line`, await emailLine.textContent(), email);
    const [n, e] = [await nameLine.boundingBox(), await emailLine.boundingBox()];
    check(`${email} email below the name`, e.y >= n.y + n.height, true);
  }
  await page.screenshot({ path: OUT });
} else {
  await fake('/__invitations', 'POST', { email: 'eva@example.com', invitedBy: null });
  await signIn();
  await page.goto(`${WEB}/organizations/${ACME}/invitations`);
  const headers = await page.locator('main table thead th').allTextContents();
  const col = headers.indexOf('Convidado por');
  check('column "Convidado por" exists', col >= 0, true);
  const r = page.locator('main table tbody tr').filter({ hasText: 'eva@example.com' });
  await r.waitFor();
  const cell = r.getByRole('cell').nth(col);
  check('eva row, Convidado por', (await cell.textContent()).trim(), 'Conta excluída');
  check('eva row, no avatar in Convidado por', await cell.locator('[data-slot="avatar"]').count(), 0);
  await page.screenshot({ path: OUT });
}
await browser.close();
process.exit(ok ? 0 : 1);
