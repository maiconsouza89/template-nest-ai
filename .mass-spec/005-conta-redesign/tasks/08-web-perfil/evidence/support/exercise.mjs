// Exercises CA-24, CA-25, CA-26 and CA-28 outside the test suite, in a real
// browser against the production server of the web and the fake API.
// Usage: node exercise.mjs <scenario> <webUrl> <fakeApiUrl> <shotDir>
import { createRequire } from 'node:module';

const require = createRequire(
  '/home/ubuntu/projects/pessoal/template-nest-ai/apps/web/package.json',
);
const { chromium } = require('@playwright/test');

const [scenario, WEB, API, SHOTS] = process.argv.slice(2);
const PASSWORDS = { 'ana@example.com': 'senha-da-ana-123', 'bia@example.com': 'senha-da-bia-123' };
const NEW_PASSWORD = 'uma-senha-nova-e-longa-123';

const fake = async (path, method, body) => {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
  return res.json().catch(() => null);
};

const check = (what, ok) => {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${what}`);
  if (!ok) process.exitCode = 1;
};

async function login(page, email, password) {
  await page.goto(`${WEB}/login`);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill(password);
  await page.getByRole('main').getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'));
}

const header = (page) =>
  page.getByRole('main').locator('header').filter({ has: page.locator('[data-slot="person-name"]'), visible: true });

const browser = await chromium.launch();
try {
  await fake('/__state', 'POST', { state: 'ok' }).catch(() => {});
  await fake('/__auth', 'DELETE');
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  if (scenario === 'CA-24') {
    await fake('/__accounts', 'PATCH', { email: 'ana@example.com', name: 'Ana Souza' });
    await login(page, 'ana@example.com', PASSWORDS['ana@example.com']);
    await page.goto(`${WEB}/`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: /^Menu da conta/ }).click();
    await page.getByRole('menuitem', { name: 'Conta', exact: true }).click();
    await page.waitForURL(`${WEB}/account`);
    check('URL is /account', new URL(page.url()).pathname === '/account');
    const text = await header(page).innerText();
    check(`header has "Ana Souza" (${JSON.stringify(text)})`, text.includes('Ana Souza'));
    check('header has "ana@example.com"', text.includes('ana@example.com'));
    check('avatar is "AS"', (await header(page).locator('[data-slot="avatar"]').innerText()).trim() === 'AS');
    const nav = page.getByRole('navigation', { name: 'Seções da conta' });
    const labels = await nav.getByRole('link').allInnerTexts();
    check(`tabs are ${JSON.stringify(labels)}`, JSON.stringify(labels) === JSON.stringify(['Perfil', 'Segurança', 'Zona de perigo']));
    const currents = await nav.getByRole('link').evaluateAll((links) => links.map((l) => l.getAttribute('aria-current')));
    check(`aria-current ${JSON.stringify(currents)}`, JSON.stringify(currents) === JSON.stringify(['page', null, null]));
    await page.screenshot({ path: `${SHOTS}/CA-24.png`, fullPage: true });
  }

  if (scenario === 'CA-25') {
    await login(page, 'ana@example.com', PASSWORDS['ana@example.com']);
    await page.goto(`${WEB}/account`);
    check('header starts with "Sem nome"', (await header(page).innerText()).includes('Sem nome'));
    await page.getByLabel('Nome', { exact: true }).fill('Ana Souza');
    await page.getByRole('main').getByRole('button', { name: 'Salvar' }).click();
    await page.waitForURL(`${WEB}/account?notice=profile-saved`);
    await page.getByText('Perfil salvo').waitFor();
    check('notice "Perfil salvo" shown', await page.getByText('Perfil salvo').isVisible());
    check('header shows "Ana Souza"', (await header(page).innerText()).includes('Ana Souza'));
    check('account menu is "Menu da conta: Ana Souza ana@example.com"', (await page.getByRole('button', { name: 'Menu da conta: Ana Souza ana@example.com', exact: true }).count()) === 1);
    await page.screenshot({ path: `${SHOTS}/CA-25.png`, fullPage: true });
    await page.goto(`${WEB}/`);
    const h1 = (await page.getByRole('heading', { level: 1 }).innerText()).trim();
    check(`Início says "Olá, Ana!" (${JSON.stringify(h1)})`, h1 === 'Olá, Ana!');
  }

  if (scenario === 'CA-26') {
    const email = 'ana.souza@example.com';
    await page.goto(`${WEB}/register`);
    await page.getByLabel('Nome', { exact: true }).fill('Ana Souza');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Senha', { exact: true }).fill(NEW_PASSWORD);
    await page.getByRole('main').getByRole('button', { name: 'Criar conta' }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/register'));
    await fake('/__accounts', 'PATCH', { email, name: null });
    if (new URL(page.url()).pathname.startsWith('/login')) await login(page, email, NEW_PASSWORD);
    await page.goto(`${WEB}/account`);
    const text = await header(page).innerText();
    check(`header has "Sem nome" (${JSON.stringify(text)})`, text.includes('Sem nome'));
    check('header has the email', text.includes(email));
    check('avatar is "AN"', (await header(page).locator('[data-slot="avatar"]').innerText()).trim() === 'AN');
    const menu = page.getByRole('button', { name: `Menu da conta: Sem nome ${email}`, exact: true });
    check(`account menu is "Menu da conta: Sem nome ${email}"`, (await menu.count()) === 1);
    check('account menu avatar is "AN"', (await menu.locator('[data-slot="avatar"]').innerText()).trim() === 'AN');
    const save = page.getByRole('main').getByRole('button', { name: 'Salvar' });
    await page.waitForLoadState('networkidle');
    check('Save disabled while Name is unchanged', await save.isDisabled());
    await page.getByLabel('Nome', { exact: true }).fill('Ana');
    check('Save enabled after typing', await save.isEnabled());
    await page.getByLabel('Nome', { exact: true }).fill('');
    check('Save disabled again when back to empty', await save.isDisabled());
    await page.screenshot({ path: `${SHOTS}/CA-26.png`, fullPage: true });
    await page.goto(`${WEB}/`);
    const h1 = (await page.getByRole('heading', { level: 1 }).innerText()).trim();
    check(`Início says "Olá!" (${JSON.stringify(h1)})`, h1 === 'Olá!');
  }

  if (scenario === 'CA-28') {
    await fake('/__accounts', 'PATCH', { email: 'ana@example.com', role: 'admin' });
    await login(page, 'ana@example.com', PASSWORDS['ana@example.com']);
    await page.goto(`${WEB}/account`);
    check('Ana (admin) sees "Administrador do sistema"', await page.getByRole('main').getByText('Administrador do sistema', { exact: true }).isVisible());
    await page.screenshot({ path: `${SHOTS}/CA-28-ana.png`, fullPage: true });
    await page.context().clearCookies();
    await login(page, 'bia@example.com', PASSWORDS['bia@example.com']);
    await page.goto(`${WEB}/account`);
    const main = await page.getByRole('main').innerText();
    check('Bia\'s page is hers', main.includes('bia@example.com'));
    for (const word of ['Administrador', 'Usuário', 'Papel']) {
      check(`Bia (user) does not see "${word}"`, !main.includes(word));
    }
    await page.screenshot({ path: `${SHOTS}/CA-28-bia.png`, fullPage: true });
  }
} finally {
  await browser.close();
}
