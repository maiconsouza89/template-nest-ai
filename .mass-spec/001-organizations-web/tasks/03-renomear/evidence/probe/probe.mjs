// Exercises CA-09/10/27 in a real browser against the standalone web + fake API,
// outside the test suite. Usage: node probe.mjs <web-dir> <scenario>
import { createRequire } from 'node:module';
const [webDir, scenario] = process.argv.slice(2);
const require = createRequire(`${webDir}/package.json`);
const { chromium } = require('@playwright/test');
const WEB = process.env.WEB_URL, API = process.env.FAKE_URL;
const ORG = '0198c0de-0000-7000-8000-000000000010';
const fake = (p, m, b) => fetch(API + p, { method: m, headers: { 'content-type': 'application/json' }, body: b && JSON.stringify(b) });
await fake('/__state', 'POST', { state: 'ok' });
await fake('/__auth', 'DELETE');
const browser = await chromium.launch();
const page = await browser.newPage({ baseURL: WEB });
const vis = (l) => l.filter({ visible: true });
await page.goto('/login');
await vis(page.getByLabel('Email', { exact: true })).fill('ana@example.com');
await vis(page.getByLabel('Senha', { exact: true })).fill('senha-da-ana-123');
await vis(page.getByRole('button', { name: 'Entrar' })).click();
await page.waitForURL((u) => !u.pathname.startsWith('/login'));
await page.goto(`/organizations/${ORG}`);
const nameField = vis(page.getByLabel('Nome', { exact: true }));
await nameField.waitFor();
console.log('before: h1 =', await page.getByRole('heading', { level: 1 }).innerText(), '| field =', await nameField.inputValue());
let ok = false;
if (scenario === 'CA-27') { await fake('/__auth/unverify', 'POST', { email: 'ana@example.com' }); console.log('ana unverified'); }
await nameField.fill(scenario === 'CA-10' ? '' : 'Acme Brasil');
await vis(page.getByRole('button', { name: 'Salvar nome' })).click();
await page.waitForTimeout(2500);
const h1 = await page.getByRole('heading', { level: 1 }).innerText();
console.log('after: h1 =', h1);
if (scenario === 'CA-09') {
  const status = vis(page.getByRole('status'));
  const texts = await status.allInnerTexts();
  console.log('role=status alerts:', JSON.stringify(texts));
  ok = h1 === 'Acme Brasil' && texts.some((t) => t.includes('Nome da organização alterado'));
} else if (scenario === 'CA-10') {
  const err = await vis(page.locator('[data-slot="field-error"]')).allInnerTexts();
  console.log('field errors:', JSON.stringify(err), '| aria-invalid =', await nameField.getAttribute('aria-invalid'));
  const reqs = await (await fake('/__auth', 'GET')).json();
  const patches = reqs.requests.filter((r) => r.method === 'PATCH');
  console.log('PATCH requests to the API:', patches.length);
  await page.reload();
  const h1r = await page.getByRole('heading', { level: 1 }).innerText();
  console.log('after reload: h1 =', h1r);
  ok = err.includes('Informe o nome da organização') && h1r === 'Acme';
} else if (scenario === 'CA-27') {
  const alert = vis(page.locator('form [data-slot="alert"]'));
  console.log('form alert:', JSON.stringify(await alert.innerText()));
  const link = alert.getByRole('link', { name: 'Ir para a conta' });
  const href = await link.getAttribute('href');
  console.log('link "Ir para a conta" href =', href, '| focused alert =', await alert.evaluate((e) => e === document.activeElement));
  const text = await alert.innerText();
  await page.reload();
  const h1r = await page.getByRole('heading', { level: 1 }).innerText();
  console.log('after reload: h1 =', h1r);
  ok = text.includes('Confirme seu email para mudar a organização.') && href === '/account' && h1r === 'Acme';
}
await browser.close();
console.log(ok ? 'SCENARIO OK' : 'SCENARIO FAILED');
process.exit(ok ? 0 : 1);
