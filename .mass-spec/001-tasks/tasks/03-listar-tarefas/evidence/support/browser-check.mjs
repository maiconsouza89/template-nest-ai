// Drives the built web (standalone) against the fake API on its own ports, outside the test suite,
// and checks one scenario of 03-listar-tarefas by what the browser shows. Usage: node manual.mjs CA-13 [screenshot.png]
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const WEB_DIR = '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/001-tasks/03-listar-tarefas/apps/web';
const { chromium } = createRequire(`${WEB_DIR}/package.json`)('@playwright/test');
const [scenario, shot] = process.argv.slice(2);
const API = 'http://127.0.0.1:4955';
const WEB = 'http://localhost:3955';

const procs = [
  spawn('node', ['test/fake-api.ts'], { cwd: WEB_DIR, env: { ...process.env, PORT: '4955' }, stdio: 'ignore' }),
  spawn('node', ['.next/standalone/apps/web/server.js'], {
    cwd: WEB_DIR, env: { ...process.env, API_URL: API, PORT: '3955', HOSTNAME: 'localhost' }, stdio: 'ignore',
  }),
];
const up = async (url) => {
  for (let i = 0; i < 100; i += 1) {
    try { if ((await fetch(url)).status < 500) return; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`not up: ${url}`);
};
const drive = async (method, path, body) => {
  const res = await fetch(`${API}${path}`, { method, body: body && JSON.stringify(body) });
  assert.ok(res.ok, `${method} ${path} -> ${res.status}`);
  return res.status === 204 ? undefined : res.json();
};

let browser;
let code = 0;
try {
  await up(`${API}/health`);
  await up(`${WEB}/login`);
  await drive('DELETE', '/__auth');
  browser = await chromium.launch();
  const page = await browser.newPage();
  const login = async (email, password) => {
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Senha', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Entrar' }).click();
  };
  const main = page.getByRole('main');
  const show = async () => {
    await page.waitForLoadState('networkidle');
    console.log(`URL: ${page.url()}`);
    console.log(`title: ${await page.title()}`);
    console.log(`main:\n${(await main.innerText()).replace(/^/gm, '  | ')}`);
    const links = await main.getByRole('link').evaluateAll((all) => all.map((a) => `${a.textContent} -> ${a.getAttribute('href')}`));
    console.log(`links in main: ${JSON.stringify(links)}`);
    return links;
  };
  const ANA = ['ana@example.com', 'senha-da-ana-123'];

  if (scenario === 'CA-13') {
    const a = await drive('POST', '/__tasks', { title: 'Escrever o relatório', status: 'todo', dueAt: '2026-12-24T12:00:00Z' });
    const b = await drive('POST', '/__tasks', { title: 'Revisar contrato', status: 'done' });
    await page.goto(`${WEB}/login`); await login(...ANA); await page.waitForURL((u) => u.pathname !== '/login');
    await page.goto(`${WEB}/tasks`);
    await main.getByRole('heading', { level: 1 }).waitFor();
    const links = await show();
    assert.equal(await main.getByRole('heading', { level: 1 }).innerText(), 'Tarefas da Acme');
    const rows = await main.getByRole('listitem').allInnerTexts();
    assert.equal(rows.length, 2);
    assert.match(rows[0], /Escrever o relatório[\s\S]*A fazer[\s\S]*24\/12\/2026 09:00/);
    assert.match(rows[1], /Revisar contrato[\s\S]*Concluída/);
    assert.doesNotMatch(rows[1], /\d{2}\/\d{2}\/\d{4}|Prazo/);
    assert.ok(links.includes(`Escrever o relatório -> /tasks/${a.id}`));
    assert.ok(links.includes(`Revisar contrato -> /tasks/${b.id}`));
    assert.ok(links.includes('Nova tarefa -> /tasks/new'));
    // The browser never calls the API: only the web origin.
    const origins = new Set();
    page.on('request', (r) => origins.add(new URL(r.url()).origin));
    await page.reload(); await page.waitForLoadState('networkidle');
    console.log(`origins the browser requested: ${[...origins].join(', ')}`);
    assert.deepEqual([...origins], [WEB]);
  } else if (scenario === 'CA-14') {
    await page.goto(`${WEB}/login`); await login(...ANA); await page.waitForURL((u) => u.pathname !== '/login');
    await page.goto(`${WEB}/tasks`);
    await main.getByRole('heading', { level: 1 }).waitFor();
    const links = await show();
    assert.equal(await main.getByRole('heading', { level: 1 }).innerText(), 'Tarefas da Acme');
    assert.ok((await main.innerText()).includes('Nenhuma tarefa nesta organização.'));
    assert.equal(await main.getByRole('listitem').count(), 0);
    assert.ok(links.includes('Nova tarefa -> /tasks/new'));
  } else if (scenario === 'CA-15') {
    // bia: an account of the start, verified, member of no organization.
    const { memberships } = await drive('GET', '/__auth');
    assert.ok(!memberships.some((m) => m.email === 'bia@example.com'));
    await page.goto(`${WEB}/login`); await login('bia@example.com', 'senha-da-bia-123'); await page.waitForURL((u) => u.pathname !== '/login');
    await page.goto(`${WEB}/tasks`);
    await main.getByRole('heading', { level: 1 }).waitFor();
    const links = await show();
    assert.ok((await main.innerText()).includes('Você não é membro de nenhuma organização.'));
    assert.ok(links.includes('Criar organização -> /organizations/new'));
    assert.ok(!links.some((l) => l.startsWith('Nova tarefa')));
  } else if (scenario === 'CA-20') {
    await drive('POST', '/__tasks', { title: 'Escrever o relatório' });
    await drive('POST', '/__auth/unverify', { email: 'ana@example.com' });
    await page.goto(`${WEB}/login`); await login(...ANA); await page.waitForURL((u) => u.pathname !== '/login');
    await page.goto(`${WEB}/tasks`);
    await main.getByRole('heading', { level: 1 }).waitFor();
    const links = await show();
    const text = await main.innerText();
    assert.ok(text.includes('Confirme seu email para ver as tarefas.'));
    assert.ok(links.includes('Ir para a conta -> /account'));
    assert.ok(!text.includes('Escrever o relatório'));
    assert.ok(!text.includes('Email is not verified'), 'the English detail of the API must not show');
  } else if (scenario === 'CA-22') {
    await page.goto(`${WEB}/tasks`);
    console.log(`without a session, /tasks went to: ${page.url()}`);
    const at = new URL(page.url());
    assert.equal(at.pathname, '/login');
    assert.equal(at.searchParams.get('next'), '/tasks');
    await login(...ANA);
    await page.waitForURL(`${WEB}/tasks`);
    await main.getByRole('heading', { level: 1 }).waitFor();
    await show();
    assert.equal(page.url(), `${WEB}/tasks`);
    assert.equal(await main.getByRole('heading', { level: 1 }).innerText(), 'Tarefas da Acme');
  } else {
    throw new Error(`unknown scenario: ${scenario}`);
  }
  if (shot) { await page.screenshot({ path: shot, fullPage: true }); console.log(`screenshot: ${shot}`); }
  console.log(`${scenario}: as the scenario says`);
} catch (error) {
  console.error(`${scenario}: FAILED\n${error.stack}`);
  code = 1;
} finally {
  await browser?.close();
  for (const p of procs) p.kill();
}
process.exit(code);
