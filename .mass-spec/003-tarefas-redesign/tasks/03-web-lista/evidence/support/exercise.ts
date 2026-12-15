// Exercises the scenarios of 03-web-lista against the built web (standalone
// server) and the fake API already running, outside the Playwright tests.
// Usage: FAKE_API_URL=http://127.0.0.1:4913 WEB_URL=http://localhost:3913 \
//   node exercise.ts CA-08
import { createRequire } from 'node:module';

const WEB = '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/003-tarefas-redesign/03-web-lista/apps/web';
const require = createRequire(`${WEB}/package.json`);
const { chromium } = require('@playwright/test');
// The same calls as apps/web/test/e2e/support.ts, by hand.
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const FAKE_ORGANIZATION = { id: '0198c0de-0000-7000-8000-000000000010' };
async function fakeApi(path: string, method: string, body?: unknown) {
  const response = await fetch(`${process.env.FAKE_API_URL}${path}`, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status}`);
  return response;
}
const setApiState = (state: string) => fakeApi('/__state', 'POST', { state });
const resetAuth = () => fakeApi('/__auth', 'DELETE');
const addMember = (id: string, email: string, role: string) =>
  fakeApi(`/__organizations/${id}/members`, 'POST', { email, role });
const createTask = (task: Record<string, unknown>) => fakeApi('/__tasks', 'POST', task);
async function signIn(page: any) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).filter({ visible: true }).fill(ANA);
  await page.getByLabel('Senha', { exact: true }).filter({ visible: true }).fill('senha-da-ana-123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.getByText(ANA).first().waitFor();
}

const scenario = process.argv[2];
const OUT = '/tmp/claude-1000/s/785899933515/scratchpad/v03';
let failed = false;
const check = (label: string, actual: unknown, expected: unknown) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed = true;
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label}: ${JSON.stringify(actual)}${ok ? '' : ` (expected ${JSON.stringify(expected)})`}`);
};

await setApiState('ok');
await resetAuth();
const browser = await chromium.launch();
const page = await browser.newPage({
  baseURL: process.env.WEB_URL,
  viewport: { width: 1440, height: 900 },
});
const main = page.getByRole('main');
const tabTexts = async () =>
  (await main.getByRole('tab').allInnerTexts()).map((t: string) => t.replace(/\s+/g, ' ').trim());
const titles = async () => main.locator('tbody tr').getByRole('link').allInnerTexts();
const settle = () => page.waitForLoadState('networkidle');

try {
  if (scenario === 'CA-08') {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await createTask({ title: 'Escrever o relatório', status: 'todo', assignee: BIA, dueAt: '2026-12-25T02:59:00.000Z' });
    await signIn(page);
    await page.goto('/tasks');
    await main.locator('tbody tr a').first().waitFor();
    check('headers', await main.getByRole('columnheader').allInnerTexts(), ['Título', 'Status', 'Responsável', 'Prazo', 'Autor']);
    const cells = (await main.locator('tbody tr').first().getByRole('cell').allInnerTexts()).map((t: string) => t.replace(/\s+/g, ' ').trim());
    check('row cells', cells, ['Escrever o relatório', 'A fazer', 'B bia@example.com', '24/12/2026', 'A ana@example.com']);
    check('title link href starts /tasks/', (await main.getByRole('link', { name: 'Escrever o relatório' }).getAttribute('href'))?.startsWith('/tasks/'), true);
    check('author', cells[4].endsWith(ANA), true);
  } else if (scenario === 'CA-09') {
    await createTask({ title: 'Escrever o relatório', status: 'todo' });
    await createTask({ title: 'Pagar contas', status: 'todo' });
    await createTask({ title: 'Preparar a apresentação', status: 'doing' });
    await createTask({ title: 'Revisar relatório', status: 'done' });
    await signIn(page);
    await page.goto('/tasks');
    await main.locator('tbody tr a').first().waitFor();
    check('tabs', await tabTexts(), ['Todas 4', 'A fazer 2', 'Em andamento 1', 'Concluída 1']);
    await main.getByRole('tab', { name: /^A fazer/ }).click();
    await page.waitForURL('**/tasks?status=todo');
    await settle();
    check('url', new URL(page.url()).search, '?status=todo');
    check('titles', await titles(), ['Pagar contas', 'Escrever o relatório']);
    check('tabs after', await tabTexts(), ['Todas 4', 'A fazer 2', 'Em andamento 1', 'Concluída 1']);
  } else if (scenario === 'CA-10') {
    await createTask({ title: 'Escrever o relatório', status: 'todo' });
    await createTask({ title: 'Revisar relatório', status: 'done' });
    await createTask({ title: 'Pagar contas', status: 'todo' });
    await signIn(page);
    await page.goto('/tasks');
    await main.locator('tbody tr a').first().waitFor();
    const search = main.getByRole('searchbox', { name: 'Buscar tarefas' });
    await search.fill('relat');
    await search.press('Enter');
    await page.waitForURL('**/tasks?q=relat');
    await settle();
    check('url', new URL(page.url()).search, '?q=relat');
    check('titles', (await titles()).sort(), ['Escrever o relatório', 'Revisar relatório']);
    check('tabs', await tabTexts(), ['Todas 2', 'A fazer 1', 'Em andamento 0', 'Concluída 1']);
  } else if (scenario === 'CA-11') {
    await createTask({ title: 'Pagar contas', status: 'todo' });
    await signIn(page);
    await page.goto('/tasks');
    await main.locator('tbody tr a').first().waitFor();
    const search = main.getByRole('searchbox', { name: 'Buscar tarefas' });
    await search.fill('relatório');
    await main.getByRole('button', { name: 'Buscar' }).click();
    await page.waitForURL(/q=/);
    await settle();
    check('empty title', await main.getByText('Nenhuma tarefa encontrada').isVisible(), true);
    check('clear link', await main.getByRole('link', { name: 'Limpar busca' }).count(), 1);
    check('table', await main.getByRole('table').count(), 0);
    await page.screenshot({ path: `${OUT}/CA-11-search-empty.png`, fullPage: true });
    await main.getByRole('link', { name: 'Limpar busca' }).click();
    await page.waitForURL((u: URL) => u.pathname === '/tasks' && u.search === '');
    await main.locator('tbody tr a').first().waitFor();
    check('url after clear', new URL(page.url()).pathname + new URL(page.url()).search, '/tasks');
    check('titles after clear', await titles(), ['Pagar contas']);
  } else if (scenario === 'CA-12') {
    await signIn(page);
    await page.goto('/tasks');
    await main.getByText('Nenhuma tarefa ainda').waitFor();
    check('first use text', await main.getByText('Nenhuma tarefa ainda').isVisible(), true);
    const newTask = main.getByRole('link', { name: 'Nova tarefa' });
    check('Nova tarefa links', await newTask.count(), 1);
    check('Nova tarefa href', await newTask.getAttribute('href'), '/tasks/new');
    check('table', await main.getByRole('table').count(), 0);
    await page.screenshot({ path: `${OUT}/CA-12-first-use.png`, fullPage: true });
    await newTask.click();
    await page.waitForURL('**/tasks/new');
    check('after click', new URL(page.url()).pathname, '/tasks/new');
  } else {
    throw new Error(`unknown scenario ${scenario}`);
  }
  if (scenario !== 'CA-11' && scenario !== 'CA-12') {
    await page.screenshot({ path: `${OUT}/${scenario}.png`, fullPage: true });
  }
} catch (error) {
  failed = true;
  console.log('ERROR', error);
} finally {
  await browser.close();
}
console.log(failed ? 'RESULT: FAIL' : 'RESULT: PASS');
process.exit(failed ? 1 : 0);
