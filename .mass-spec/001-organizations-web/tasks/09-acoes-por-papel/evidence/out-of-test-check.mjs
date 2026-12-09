// Out-of-test check of 09-acoes-por-papel: drives the built web (WEB) against
// the fake API (API) in a real browser, outside the test files.
import { chromium } from '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-organizations-web/09-acoes-por-papel/apps/web/node_modules/@playwright/test/index.mjs';

const WEB = 'http://localhost:3927';
const API = 'http://127.0.0.1:4911';
const PASSWORDS = { 'ana@example.com': 'senha-da-ana-123', 'bia@example.com': 'senha-da-bia-123' };
const ANA = 'ana@example.com', BIA = 'bia@example.com', CAIO = 'caio@example.com', CARLA = 'carla@example.com';
const scenario = process.argv[2];
let failed = 0;
const check = (label, ok) => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}`); if (!ok) failed++; };

async function api(path, method, body) {
  const r = await fetch(API + path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status}`);
  return r;
}
const org = async (name, members) => (await (await api('/__organizations', 'POST', { name, members })).json()).id;

async function login(page, account, waitHeader = true) {
  await page.goto(WEB + '/login');
  await page.getByLabel('Email', { exact: true }).fill(account);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORDS[account]);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL('**/account');
  if (waitHeader) await page.getByRole('banner').getByText(account).waitFor();
}
const main = (p) => p.getByRole('main');
const visible = (l) => l.filter({ visible: true });
const membersRegion = (p) => visible(p.getByRole('region', { name: 'Membros' }));
const row = (p, who) => membersRegion(p).getByRole('listitem').filter({ hasText: who });
const count = (l) => l.count();
const settle = (p) => p.waitForLoadState('networkidle');

await api('/__auth', 'DELETE');
const browser = await chromium.launch();
try {
  if (scenario === 'CA-11') {
    const id = await org('Acme', [{ email: ANA, role: 'owner' }, { email: BIA, role: 'member' }]);
    await api('/__invitations', 'POST', { email: CARLA, organizationId: id });
    const page = await browser.newPage();
    await login(page, BIA);
    await page.goto(`${WEB}/organizations/${id}`);
    await membersRegion(page).waitFor(); await settle(page);
    check('name "Acme" as heading', (await page.getByRole('heading', { level: 1 }).textContent()) === 'Acme');
    check('row of ana', (await count(row(page, ANA))) === 1);
    check('row of bia', (await count(row(page, BIA))) === 1);
    check('"Sair da organização" shown', (await count(visible(main(page).getByRole('link', { name: 'Sair da organização' })))) === 1);
    check('no "Nome" field', (await count(visible(page.getByLabel('Nome', { exact: true })))) === 0);
    check('no "Convidar" button', (await count(visible(main(page).getByRole('button', { name: 'Convidar' })))) === 0);
    check('no "Convites pendentes" section (with a pending invitation)', (await count(visible(page.getByRole('region', { name: 'Convites pendentes' })))) === 0);
    check('no role select', (await count(visible(main(page).getByRole('combobox')))) === 0);
    check('no "Remover"', (await count(visible(main(page).getByText('Remover', { exact: true })))) === 0);
  } else if (scenario === 'CA-12') {
    const id = await org('Acme', [{ email: ANA, role: 'owner' }, { email: BIA, role: 'admin' }, { email: CAIO, role: 'member' }]);
    const page = await browser.newPage();
    await login(page, BIA);
    await page.goto(`${WEB}/organizations/${id}`);
    await membersRegion(page).waitFor(); await settle(page);
    check('exactly one "Remover" on the page', (await count(visible(main(page).getByRole('link', { name: 'Remover' })))) === 1);
    check('"Remover" in the row of caio', (await count(row(page, CAIO).getByRole('link', { name: 'Remover' }))) === 1);
    check('no "Remover" in the row of ana', (await count(row(page, ANA).getByRole('link', { name: 'Remover' }))) === 0);
    check('no role change in any row', (await count(visible(membersRegion(page).getByRole('combobox')))) === 0);
    const options = await visible(page.getByRole('region', { name: 'Convites pendentes' })).getByLabel('Papel', { exact: true }).locator('option').allTextContents();
    console.log('     invitation roles:', JSON.stringify(options));
    check('invitation offers only "membro"', JSON.stringify(options) === '["membro"]');
  } else if (scenario === 'CA-28') {
    const id = await org('Acme', [{ email: ANA, role: 'owner' }, { email: BIA, role: 'admin' }, { email: CAIO, role: 'member' }]);
    const page = await browser.newPage();
    await login(page, BIA);
    await page.goto(`${WEB}/organizations/${id}`);
    await membersRegion(page).waitFor();
    await row(page, CAIO).getByRole('link', { name: 'Remover' }).click();
    await visible(page.getByText(`Remover ${CAIO} da Acme?`)).waitFor();
    await api(`/__organizations/${id}/members`, 'PATCH', { email: BIA, role: 'member' });
    await row(page, CAIO).getByRole('button', { name: 'Remover' }).click();
    await visible(main(page).getByRole('alert')).waitFor(); await settle(page);
    const alert = await visible(main(page).getByRole('alert')).textContent();
    console.log('     alert:', JSON.stringify(alert), 'url:', page.url());
    check('alert "Você não tem mais permissão para isso."', alert.includes('Você não tem mais permissão para isso.'));
    check('"Seu papel: membro"', (await count(visible(page.getByText('Seu papel: membro')))) === 1);
    check('no "Remover"', (await count(visible(main(page).getByText('Remover', { exact: true })))) === 0);
    const members = await (await api('/__auth', 'GET')).json();
    check('caio still in the members (API)', JSON.stringify(members).includes(CAIO));
  } else if (scenario === 'CA-29') {
    const id = await org('Acme', [{ email: ANA, role: 'owner' }, { email: BIA, role: 'member' }]);
    const page = await browser.newPage();
    await login(page, ANA);
    await page.goto(`${WEB}/organizations/${id}`);
    await membersRegion(page).waitFor();
    await row(page, BIA).getByRole('link', { name: 'Remover' }).click();
    await visible(page.getByText(`Remover ${BIA} da Acme?`)).waitFor();
    await api(`/__organizations/${id}/members`, 'DELETE', { email: BIA });
    await row(page, BIA).getByRole('button', { name: 'Remover' }).click();
    await visible(main(page).getByRole('alert')).waitFor(); await settle(page);
    const alert = await visible(main(page).getByRole('alert')).textContent();
    console.log('     alert:', JSON.stringify(alert));
    check('alert "bia@example.com não está mais na organização."', alert.includes(`${BIA} não está mais na organização.`));
    check('no row of bia', (await count(row(page, BIA))) === 0);
    check('row of ana still there', (await count(row(page, ANA))) === 1);
  } else if (scenario === 'CA-30') {
    const id = await org('Acme', [{ email: ANA, role: 'owner' }]);
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await login(page, ANA, false);
    for (const path of ['/organizations', `/organizations/${id}`]) {
      await page.goto(WEB + path);
      const shown = await page.getByText('Para ver e gerir as organizações, ligue o JavaScript do navegador.', { exact: true }).isVisible();
      check(`${path} asks for JavaScript`, shown);
    }
    const js = await browser.newPage();
    await login(js, ANA);
    await js.goto(`${WEB}/organizations/${id}`);
    await membersRegion(js).waitFor();
    check('with JavaScript, the notice is not visible', !(await js.getByText('Para ver e gerir as organizações, ligue o JavaScript do navegador.', { exact: true }).isVisible()));
  } else throw new Error('scenario?');
} finally {
  await browser.close();
}
console.log(failed ? `${failed} check(s) failed` : `${scenario}: all checks passed`);
process.exit(failed ? 1 : 0);
