// Verificação por fora do teste (rodada 01 de 04-remover): sobe a API falsa e
// o servidor standalone do web em portas próprias e dirige um Chromium.
// Uso: node exercise-round-01.mjs <CA-16|CA-17|CA-18|roles>
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const WEB_DIR = path.resolve(import.meta.dirname, '../../../../../apps/web');
const require = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = require('@playwright/test');

const API = 'http://127.0.0.1:4917';
const WEB = 'http://localhost:3917';
const ACME = '0198c0de-0000-7000-8000-000000000010';
const DETAIL = `${WEB}/organizations/${ACME}`;
const which = process.argv[2];

const children = [];
const start = (cmd, args, env) => {
  const child = spawn(cmd, args, { cwd: WEB_DIR, env: { ...process.env, ...env }, stdio: 'ignore' });
  children.push(child);
};
const waitFor = async (url) => {
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(url)).status < 500) return; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no answer from ${url}`);
};
const drive = async (p, method, body) => {
  const r = await fetch(`${API}${p}`, { method, body: body && JSON.stringify(body) });
  if (!r.ok) throw new Error(`${method} ${p}: ${r.status}`);
  return r.json().catch(() => null);
};
const membersOfAcme = async () =>
  (await drive('/__auth', 'GET')).memberships
    .filter((m) => m.organizationId === ACME)
    .map((m) => `${m.email}:${m.role}`);
let failures = 0;
const check = (label, ok, extra = '') => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}${extra ? ` (${extra})` : ''}`);
  if (!ok) failures++;
};

start('node', ['test/fake-api.ts'], { PORT: '4917' });
start('node', ['.next/standalone/apps/web/server.js'], { API_URL: API, PORT: '3917', HOSTNAME: 'localhost' });
const browser = await chromium.launch();
try {
  await waitFor(`${API}/health`);
  await waitFor(WEB);
  await drive('/__auth', 'DELETE');
  await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'bia@example.com', role: 'member' });
  const page = await browser.newPage();
  const signIn = async (email, secret) => {
    await page.goto(`${WEB}/login`);
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Senha', { exact: true }).fill(secret);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.getByRole('banner').getByText(email).waitFor();
  };
  const section = () => page.getByRole('region', { name: 'Membros' }).filter({ visible: true });
  const row = (email) => section().getByRole('listitem').filter({ hasText: email });
  const mainAlerts = () => page.getByRole('main').locator('[role=alert],[role=status]').filter({ visible: true });

  if (which === 'roles') {
    // Limites: o link só para quem a OrganizationsPolicy deixa remover.
    await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'caio@example.com', role: 'admin' });
    await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'carla@example.com', role: 'member' });
    await signIn('ana@example.com', 'senha-da-ana-123');
    await page.goto(DETAIL);
    await row('carla@example.com').waitFor();
    for (const [email, n] of [['ana@example.com', 0], ['bia@example.com', 1], ['caio@example.com', 1], ['carla@example.com', 1]]) {
      const c = await row(email).getByRole('link', { name: 'Remover' }).count();
      check(`owner ana: links "Remover" na linha de ${email} = ${n}`, c === n, `achou ${c}`);
    }
    await page.context().clearCookies();
    // bia vira admin: só remove membros, e não a si.
    await drive('/__auth', 'DELETE');
    await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'bia@example.com', role: 'admin' });
    await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'caio@example.com', role: 'admin' });
    await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'carla@example.com', role: 'member' });
    await signIn('bia@example.com', 'senha-da-bia-123');
    await page.goto(DETAIL);
    await row('carla@example.com').waitFor();
    for (const [email, n] of [['ana@example.com', 0], ['bia@example.com', 0], ['caio@example.com', 0], ['carla@example.com', 1]]) {
      const c = await row(email).getByRole('link', { name: 'Remover' }).count();
      check(`admin bia: links "Remover" na linha de ${email} = ${n}`, c === n, `achou ${c}`);
    }
    // bia vira member: nenhum link.
    await page.context().clearCookies();
    await drive('/__auth', 'DELETE');
    await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'bia@example.com', role: 'member' });
    await signIn('bia@example.com', 'senha-da-bia-123');
    await page.goto(DETAIL);
    await row('ana@example.com').waitFor();
    const c = await section().getByRole('link', { name: 'Remover' }).count();
    check('member bia: nenhum link "Remover"', c === 0, `achou ${c}`);
  } else {
    await signIn('ana@example.com', 'senha-da-ana-123');
    await page.goto(DETAIL);
    await row('bia@example.com').getByRole('link', { name: 'Remover' }).click();
    const question = page.getByText('Remover bia@example.com da Acme?', { exact: true }).filter({ visible: true });
    await question.waitFor();
    console.log(`URL da confirmação: ${page.url().replace(WEB, '')}`);
    if (which === 'CA-16') {
      check('mostra "Remover bia@example.com da Acme?"', await question.isVisible());
      check('botão "Remover" na confirmação', await row('bia@example.com').getByRole('button', { name: 'Remover' }).isVisible());
      check('link "Voltar" na confirmação', await row('bia@example.com').getByRole('link', { name: 'Voltar' }).isVisible());
      check('linha de bia ainda diz "membro"', (await row('bia@example.com').innerText()).includes('Membro') || (await row('bia@example.com').innerText()).toLowerCase().includes('membro'));
      check('a URL tem ?remove=', new URL(page.url()).searchParams.has('remove'));
      const members = await membersOfAcme();
      check('bia continua membro na API', members.includes('bia@example.com:member'), members.join(', '));
      // Link forjado com email na query: o texto vem da API.
      await page.goto(`${page.url()}&email=evil%40example.com`);
      await question.waitFor();
      check('query forjada não muda o texto', !(await page.content()).includes('evil@example.com'));
    } else if (which === 'CA-17') {
      await row('bia@example.com').getByRole('button', { name: 'Remover' }).click();
      const status = page.getByRole('status').filter({ hasText: 'bia@example.com foi removido da organização' });
      await status.waitFor();
      console.log(`URL depois: ${page.url().replace(WEB, '')}`);
      check('alerta "bia@example.com foi removido da organização"', (await status.innerText()).trim() === 'bia@example.com foi removido da organização');
      check('bia fora da lista da página', (await row('bia@example.com').count()) === 0);
      const members = await membersOfAcme();
      check('bia fora da Acme na API', !members.some((m) => m.startsWith('bia@')), members.join(', '));
    } else if (which === 'CA-18') {
      await row('bia@example.com').getByRole('link', { name: 'Voltar' }).click();
      await page.waitForURL(DETAIL);
      await question.waitFor({ state: 'detached' }).catch(() => {});
      check('URL é /organizations/<id da Acme> sem query', page.url() === DETAIL, page.url());
      check('nenhum alerta na página', (await mainAlerts().count()) === 0);
      check('sem a pergunta', (await question.count()) === 0);
      check('bia na lista da página', await row('bia@example.com').isVisible());
      const members = await membersOfAcme();
      check('bia continua membro na API', members.includes('bia@example.com:member'), members.join(', '));
    }
  }
} catch (error) {
  console.log(`FAIL ${error.message}`);
  failures++;
} finally {
  await browser.close();
  for (const child of children) child.kill();
}
console.log(failures ? `${failures} falha(s)` : 'tudo certo');
process.exit(failures ? 1 : 0);
