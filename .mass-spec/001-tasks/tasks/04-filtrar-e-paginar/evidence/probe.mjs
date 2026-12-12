// Independent probe: drives the built web (standalone) against the fake API
// in a real browser, without the test files of the unit.
// usage: node probe.mjs <web-dir> <CA-NN>
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const [webDir, scenario] = process.argv.slice(2);
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('@playwright/test');
const WEB = 'http://localhost:3914';
const API = 'http://127.0.0.1:4914';
const PASSWORD = process.env.ANA_PASSWORD;

const procs = [];
const start = (cmd, args, env) => {
  const p = spawn(cmd, args, { cwd: webDir, env: { ...process.env, ...env }, stdio: 'ignore' });
  procs.push(p);
};
const up = async (url) => {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(url)).status < 500) return; } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`not up: ${url}`);
};
const api = async (p, method, body) => {
  const r = await fetch(API + p, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) throw new Error(`${method} ${p}: ${r.status}`);
  return r;
};
const task = async (t) => (await (await api('/__tasks', 'POST', t)).json()).id;
const fails = [];
const check = (what, ok, seen) => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${what}${seen === undefined ? '' : ` -> ${JSON.stringify(seen)}`}`);
  if (!ok) fails.push(what);
};

let browser;
try {
  start('node', ['test/fake-api.ts'], { PORT: '4914' });
  await up(`${API}/health`);
  start('node', ['.next/standalone/apps/web/server.js'], { API_URL: API, PORT: '3914', HOSTNAME: 'localhost' });
  await up(WEB);
  await api('/__state', 'POST', { state: 'ok' });
  await api('/__auth', 'DELETE');

  browser = await chromium.launch();
  const page = await browser.newPage();
  const main = page.getByRole('main');
  const login = async () => {
    await page.goto(`${WEB}/login`);
    await page.getByLabel('Email').fill('ana@example.com');
    await page.getByLabel('Senha').fill(PASSWORD);
    await page.getByRole('button', { name: 'Entrar' }).click();
    await page.getByRole('banner').getByText('ana@example.com').waitFor();
  };
  const open = async (p) => {
    await page.goto(WEB + p);
    await main.getByRole('heading', { level: 1 }).waitFor();
  };
  const titles = () => main.getByRole('listitem').getByRole('link').allTextContents();
  const chosen = () => main.getByRole('navigation', { name: 'Filtrar por status' }).locator('[aria-current="page"]').allTextContents();
  const urlPath = () => { const u = new URL(page.url()); return u.pathname + u.search; };
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  if (scenario === 'CA-16') {
    await task({ title: 'A', status: 'todo' });
    await task({ title: 'B', status: 'doing' });
    await login();
    await open('/tasks');
    check('before the filter, the list has A and B', eq(await titles(), ['A', 'B']), await titles());
    await main.getByRole('link', { name: 'Em andamento', exact: true }).click();
    await page.waitForURL(/status=doing/);
    await main.getByRole('listitem').first().waitFor();
    check('URL has ?status=doing', urlPath() === '/tasks?status=doing', urlPath());
    check('list shows only B', eq(await titles(), ['B']), await titles());
    check('"Em andamento" is the chosen filter', eq(await chosen(), ['Em andamento']), await chosen());
  } else if (scenario === 'CA-17') {
    await task({ title: 'A', status: 'todo' });
    await task({ title: 'B', status: 'doing' });
    await login();
    await open('/tasks?status=done');
    const text = await main.innerText();
    check('page shows "Nenhuma tarefa com o status Concluída."', text.includes('Nenhuma tarefa com o status Concluída.'), text);
    check('no task listed', eq(await titles(), []), await titles());
  } else if (scenario === 'CA-18') {
    await task({ title: 'A', status: 'todo' });
    await task({ title: 'B', status: 'done' });
    await login();
    await open('/tasks?status=xyz');
    await main.getByRole('listitem').first().waitFor();
    check('list shows A and B', eq(await titles(), ['A', 'B']), await titles());
    check('"Todas" is the chosen filter', eq(await chosen(), ['Todas']), await chosen());
  } else if (scenario === 'CA-19') {
    const ids = [];
    const name = (n) => `T${String(n).padStart(2, '0')}`;
    for (let n = 1; n <= 21; n++) {
      ids.push(await task({ title: name(n), status: 'todo' }));
      if (n === 5) await task({ title: 'doing-intrusa', status: 'doing' });
    }
    await login();
    await open('/tasks?status=todo');
    await main.getByRole('listitem').first().waitFor();
    const first = await titles();
    check('20 first, in order of creation', eq(first, Array.from({ length: 20 }, (_, i) => name(i + 1))), first);
    const next = main.getByRole('link', { name: 'Próxima página' });
    const href = await next.getAttribute('href');
    check('"Próxima página" -> /tasks?status=todo&cursor=<id of the 20th>', href === `/tasks?status=todo&cursor=${ids[19]}`, href);
    await next.click();
    await page.waitForURL(/cursor=/);
    await main.getByRole('listitem').first().waitFor();
    await page.waitForFunction(() => document.querySelectorAll('main li').length === 1);
    check('URL of the next page', urlPath() === `/tasks?status=todo&cursor=${ids[19]}`, urlPath());
    check('next page shows only the 21st', eq(await titles(), [name(21)]), await titles());
    check('no "Próxima página" link', (await main.getByRole('link', { name: 'Próxima página' }).count()) === 0);
    check('"A fazer" still chosen', eq(await chosen(), ['A fazer']), await chosen());
  } else if (scenario === 'CA-21') {
    await task({ title: 'A', status: 'todo' });
    await login();
    await api('/__state', 'POST', { state: 'offline' });
    await page.goto(`${WEB}/tasks`);
    await main.getByText('Não foi possível').waitFor();
    const text = await main.innerText();
    check('page shows the message', text.includes('Não foi possível carregar as tarefas. Tente de novo em instantes.'), text);
    check('no task listed', eq(await titles(), []), await titles());
  } else throw new Error(`unknown scenario ${scenario}`);
} catch (error) {
  console.log(`ERROR ${error.stack}`);
  fails.push('error');
} finally {
  await browser?.close();
  try { await fetch(`${API}/__state`, { method: 'POST', body: JSON.stringify({ state: 'ok' }) }); } catch {}
  for (const p of procs) p.kill();
}
process.exit(fails.length ? 1 : 0);
