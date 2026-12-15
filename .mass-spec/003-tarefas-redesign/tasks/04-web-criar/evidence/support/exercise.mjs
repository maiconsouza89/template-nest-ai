// Exercises /tasks/new outside the test suite, against the built web and the
// fake API already running on E2E_WEB_PORT / E2E_FAKE_API_PORT.
// Usage: node exercise.mjs <scenario> <web-app-dir> <out-dir>
import { createRequire } from 'node:module';
import path from 'node:path';

const [scenario, webDir, outDir] = process.argv.slice(2);
const require = createRequire(path.join(webDir, 'package.json'));
const { chromium } = require('@playwright/test');

const WEB = `http://localhost:${process.env.E2E_WEB_PORT}`;
const FAKE = `http://127.0.0.1:${process.env.E2E_FAKE_API_PORT}`;
const ORG = '0198c0de-0000-7000-8000-000000000010';

async function fake(p, method, body) {
  const r = await fetch(`${FAKE}${p}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${method} ${p} -> ${r.status}`);
  return r.headers.get('content-type')?.includes('json') ? r.json() : null;
}

function check(cond, msg) {
  if (!cond) {
    console.error(`FAIL: ${msg}`);
    process.exit(1);
  }
  console.log(`ok: ${msg}`);
}

async function login(page) {
  await page.goto(`${WEB}/login`);
  await page.getByLabel('Email').fill('ana@example.com');
  await page.getByLabel('Senha').fill('senha-da-ana-123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL(/\/account/);
}

async function retry(fn) {
  for (let i = 0; i < 20; i++) {
    try {
      return await fn();
    } catch {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  return fn();
}

const browser = await chromium.launch();
try {
  await fake('/__auth', 'DELETE');
  await fake('/__state', 'POST', { state: 'ok' });
  await fake('/__tasks', 'DELETE').catch(() => {});
  if (scenario !== 'CA-20') {
    await fake(`/__organizations/${ORG}/members`, 'POST', {
      email: 'bia@example.com',
      role: 'member',
    }).catch(() => {});
  }
  const js = scenario !== 'CA-20';
  const context = await browser.newContext({
    javaScriptEnabled: js,
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  if (js) await page.clock.setFixedTime(new Date('2026-12-20T12:00:00-03:00'));
  await login(page);
  await page.goto(`${WEB}/tasks/new`);

  if (scenario === 'CA-20') {
    const text = 'Para criar uma tarefa, ligue o JavaScript do navegador.';
    check(await page.getByText(text, { exact: true }).filter({ visible: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false), `shows "${text}"`);
    check(
      (await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).count()) === 0,
      'no visible "Criar tarefa" button',
    );
    await page.screenshot({ path: `${outDir}/CA-20-no-javascript.png` });
    process.exit(0);
  }

  const assignee = page.getByLabel('Responsável');
  await page.getByRole('button', { name: 'Criar tarefa' }).waitFor();
  const shown = await assignee.locator('[data-slot="select-value"]').textContent();
  if (scenario === 'CA-19') {
    check(shown === 'Sem responsável', `trigger shows "${shown}"`);
    await retry(async () => {
      await assignee.click();
      await page.getByRole('listbox').waitFor({ timeout: 1000 });
    });
    const options = await page.getByRole('option').allTextContents();
    check(
      JSON.stringify(options) ===
        JSON.stringify(['Sem responsável', 'ana@example.com', 'bia@example.com']),
      `options are ${JSON.stringify(options)}`,
    );
    const selected = await page
      .getByRole('option', { name: 'Sem responsável', exact: true })
      .getAttribute('aria-selected');
    check(selected === 'true', `"Sem responsável" aria-selected=${selected}`);
    await page.screenshot({ path: `${outDir}/CA-19-assignee-open.png` });
    process.exit(0);
  }

  // CA-17 / CA-18
  await page.getByLabel('Título').fill('Escrever o relatório');
  if (scenario === 'CA-17') {
    await retry(async () => {
      await assignee.click();
      await page.getByRole('listbox').waitFor({ timeout: 1000 });
    });
    await page.getByRole('option', { name: 'bia@example.com', exact: true }).click();
  }
  const day = page.getByLabel('Prazo');
  await retry(async () => {
    await day.click();
    await page.getByRole('grid').waitFor({ timeout: 1000 });
  });
  await page.screenshot({ path: `${outDir}/${scenario}-date-picker-open.png` });
  await page
    .getByRole('grid')
    .getByRole('button', { name: /\b24 de dezembro de 2026/ })
    .click();
  check((await day.textContent())?.includes('24/12/2026'), 'day shows 24/12/2026');
  if (scenario === 'CA-18') await page.getByLabel('Hora').fill('09:00');
  await page.getByRole('button', { name: 'Criar tarefa' }).click();
  await page.waitForURL(/\/tasks\/[^/?]+\?notice=task-created/);
  check(
    await page.getByText('Tarefa Escrever o relatório criada').filter({ visible: true }).first().waitFor({ timeout: 10000 }).then(() => true, () => false),
    `on ${new URL(page.url()).pathname} with "Tarefa Escrever o relatório criada"`,
  );
  const reqs = await fake('/__requests', 'GET').catch(() => null);
  const tasks = (await fake('/__tasks', 'GET')).filter((t) => t.organizationId === ORG);
  console.log('stored task:', JSON.stringify(tasks.map(({ title, assignee, dueAt }) => ({ title, assignee, dueAt }))));
  const t = tasks[0];
  if (scenario === 'CA-17') {
    check(t.assignee?.email === 'bia@example.com', `assignee ${JSON.stringify(t.assignee)}`);
    check(t.dueAt === '2026-12-25T02:59:00.000Z', `dueAt ${t.dueAt}`);
  } else {
    check(t.dueAt === '2026-12-24T12:00:00.000Z', `dueAt ${t.dueAt}`);
  }
  void reqs;
} finally {
  await browser.close();
}
