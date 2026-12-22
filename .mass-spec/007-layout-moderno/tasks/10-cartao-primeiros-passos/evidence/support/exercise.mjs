// Exercises the getting started card outside the test suite, against the
// standalone web server (WEB) and the fake API (API) already running.
// Usage: node exercise.mjs <CA-67|CA-68|CA-69|CA-70|CA-71>
import { createRequire } from 'node:module';

const require = createRequire(
  '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/10-cartao-primeiros-passos/apps/web/package.json',
);
const { chromium } = require('@playwright/test');

const WEB = 'http://localhost:3940';
const API = 'http://127.0.0.1:4940';
const ACME = '0198c0de-0000-7000-8000-000000000010';
const PASSWORDS = {
  'ana@example.com': 'senha-da-ana-123',
  'bia@example.com': 'senha-da-bia-123',
};

const drive = async (path, method, body) => {
  const r = await fetch(API + path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${method} ${path}: ${r.status}`);
  return r;
};

const fail = (msg) => {
  console.log('FAIL:', msg);
  process.exitCode = 1;
};
const check = (cond, msg) => (cond ? console.log('ok:', msg) : fail(msg));

const sidebar = (page) =>
  page.getByRole('complementary', { name: 'Menu lateral' });
const card = (page) =>
  sidebar(page).getByRole('link', { name: 'Primeiros passos', exact: true });

async function signIn(page, account = 'ana@example.com') {
  await page.goto(WEB + '/login');
  await page.getByLabel('Email').fill(account);
  await page.getByLabel('Senha', { exact: true }).fill(PASSWORDS[account]);
  await page.getByRole('button', { name: 'Entrar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Escolha a organização' });
  const menu = sidebar(page).getByRole('button', { name: /^Menu da conta/ });
  await dialog.or(menu).first().waitFor();
  if (await dialog.isVisible()) {
    await dialog.getByRole('button').first().click();
  }
  await menu.waitFor();
}

async function openTasks(page) {
  await page.goto(WEB + '/tasks');
  await page.getByRole('main').getByRole('heading', { level: 1 }).waitFor();
  await sidebar(page).getByRole('button', { name: /^Menu da conta/ }).waitFor();
  await page.waitForLoadState('networkidle');
}

async function describeCard(page) {
  const n = await card(page).count();
  if (n === 0) return 'sem cartão';
  const text = (await card(page).innerText()).replace(/\s+/g, ' ').trim();
  const href = await card(page).getAttribute('href');
  return `cartão: "${text}" -> ${href}`;
}

async function switchTo(page, name) {
  await sidebar(page)
    .getByRole('button', { name: /^Organização ativa: / })
    .click();
  await page.getByRole('menu').getByRole('menuitemradio', { name }).click();
  await sidebar(page)
    .getByRole('button', { name: `Organização ativa: ${name}` })
    .waitFor();
}

async function closeCard(page) {
  await sidebar(page)
    .getByRole('button', { name: 'Buscar ou executar…' })
    .waitFor();
  await sidebar(page)
    .getByRole('button', { name: 'Fechar primeiros passos' })
    .click();
  await card(page).waitFor({ state: 'detached' });
}

const scenario = process.argv[2];
await drive('/__state', 'POST', { state: 'ok' });
await drive('/__auth', 'DELETE');
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
});
const page = await context.newPage();
try {
  if (scenario === 'CA-67') {
    await signIn(page);
    await openTasks(page);
    const d = await describeCard(page);
    console.log('ana (owner da Acme, sem membros, convites ou tarefas) em /tasks:', d);
    check(d.includes('1 de 3') && d.includes('Falta: convidar o time'), '1 de 3 e "Falta: convidar o time"');
    const cardBox = await card(page).boundingBox();
    const menuBox = await sidebar(page).getByRole('button', { name: /^Menu da conta/ }).boundingBox();
    check(cardBox.y + cardBox.height <= menuBox.y, 'o cartão fica acima do menu da conta');
    await card(page).click();
    await page.waitForURL(/getting-started/);
    console.log('depois do clique, URL:', page.url());
    check(page.url() === WEB + '/getting-started?step=invitations', 'o cartão leva à etapa Convites');
  } else if (scenario === 'CA-68') {
    await drive('/__invitations', 'POST', { email: 'bia@example.com' });
    await signIn(page);
    await openTasks(page);
    console.log('com um convite pendente:', await describeCard(page));
    await drive('/__tasks', 'POST', { title: 'Agendar reunião' });
    await openTasks(page);
    await page.getByRole('main').getByRole('link', { name: 'Agendar reunião' }).waitFor();
    const d = await describeCard(page);
    console.log('com convite pendente e uma tarefa (Acme já renomeada):', d);
    check(d === 'sem cartão', 'o cartão não aparece com tudo feito');
  } else if (scenario === 'CA-69') {
    await signIn(page);
    await openTasks(page);
    console.log('antes de fechar:', await describeCard(page));
    await closeCard(page);
    await page.reload();
    await openTasks(page);
    const d = await describeCard(page);
    console.log('depois de fechar e recarregar:', d);
    check(d === 'sem cartão', 'o cartão não aparece depois de recarregar');
    const cookie = (await context.cookies()).find((c) => c.name === '__Host-Http-getting-started-closed');
    console.log('cookie:', JSON.stringify(cookie && { value: cookie.value, httpOnly: cookie.httpOnly, secure: cookie.secure, sameSite: cookie.sameSite, path: cookie.path }));
    check(cookie?.value === ACME, 'o cookie guarda só o id da Acme');
  } else if (scenario === 'CA-70') {
    await drive('/__organizations', 'POST', {
      name: 'Pessoal',
      members: [{ email: 'ana@example.com', role: 'owner' }],
    });
    await signIn(page);
    await openTasks(page);
    console.log('na Acme, antes de fechar:', await describeCard(page));
    await closeCard(page);
    await switchTo(page, 'Pessoal');
    await openTasks(page);
    const d = await describeCard(page);
    console.log('trocou para Pessoal (owner, faltam etapas):', d);
    check(d.includes('1 de 3'), 'o cartão aparece na Pessoal');
    await switchTo(page, 'Acme');
    await openTasks(page);
    const back = await describeCard(page);
    console.log('de volta à Acme:', back);
    check(back === 'sem cartão', 'continua fechado na Acme');
  } else if (scenario === 'CA-71') {
    await signIn(page);
    await openTasks(page);
    console.log('ana (owner) na Acme:', await describeCard(page));
    await drive(`/__organizations/${ACME}/members`, 'POST', { email: 'bia@example.com', role: 'admin' });
    const biaContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const bia = await biaContext.newPage();
    await signIn(bia, 'bia@example.com');
    await openTasks(bia);
    const h1 = await bia.getByRole('main').getByRole('heading', { level: 1 }).innerText();
    const empty = (await bia.getByRole('main').innerText()).includes('Nenhuma tarefa');
    const d = await describeCard(bia);
    console.log(`bia (admin da Acme) em /tasks: h1 "${h1}", lista vazia: ${empty}:`, d);
    check(h1 === 'Tarefas da Acme', 'a organização ativa de bia é a Acme');
    check(d === 'sem cartão', 'o admin não vê o cartão');
  } else {
    fail(`cenário desconhecido: ${scenario}`);
  }
} catch (error) {
  fail(String(error));
} finally {
  await browser.close();
}
