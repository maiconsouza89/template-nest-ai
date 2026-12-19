// Manual check of 06-toasts against the production server, outside the e2e suite.
import { createRequire } from 'node:module';
const require = createRequire(
  '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/06-toasts/apps/web/package.json',
);
const { chromium } = require('@playwright/test');

const BASE = 'http://localhost:3936';
const OUT = '/tmp/claude-1000/s/995038686042/scratchpad';
const which = process.argv[2];

async function login(page) {
  await page.goto(`${BASE}/login`);
  await page.getByLabel('Email', { exact: true }).fill('ana@example.com');
  await page.getByLabel('Senha', { exact: true }).fill('senha-da-ana-123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await page.waitForURL(/\/account|\/tasks|\/organizations/);
}

const browser = await chromium.launch();
let ok = true;
const check = (label, cond) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${label}`);
  if (!cond) ok = false;
};
try {
  if (which === 'js') {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await login(page);
    await page.goto(`${BASE}/tasks/new`);
    await page.getByLabel('Título').fill('Agendar reunião');
    await page.getByRole('button', { name: 'Criar tarefa' }).filter({ visible: true }).click();
    const toast = page.locator('[data-sonner-toast]').filter({ hasText: 'Tarefa Agendar reunião criada' });
    await toast.waitFor({ state: 'visible' });
    const shownAt = Date.now();
    await page.mouse.move(10, 10);
    await page.waitForTimeout(800);
    const box = await toast.boundingBox();
    console.log('URL:', page.url());
    console.log('toast text:', await toast.innerText());
    console.log('role=status in toast:', await toast.getByRole('status').count());
    console.log('right gap:', 1440 - (box.x + box.width), 'bottom gap:', 900 - (box.y + box.height));
    check('CA-38 toast visible with role=status', (await toast.getByRole('status').count()) === 1);
    check('CA-38 URL without notice/title', !/[?&](notice|title)=/.test(page.url()));
    check('CA-38 bottom-right (24px)', Math.round(1440 - (box.x + box.width)) === 24 && Math.round(900 - (box.y + box.height)) === 24);
    check('CA-38 no alert in main', (await page.locator('main').getByText('Tarefa Agendar reunião criada').count()) === 0);
    await page.screenshot({ path: `${OUT}/ca38-toast.png` });
    await page.waitForTimeout(Math.max(0, 4000 - (Date.now() - shownAt)));
    check('CA-39 still visible at 4s', await toast.isVisible());
    await toast.waitFor({ state: 'detached', timeout: 2500 });
    console.log('toast gone after ms:', Date.now() - shownAt);
    check('CA-39 gone before 6.5s', (await toast.count()) === 0);
    const id = new URL(page.url()).pathname.split('/').pop();
    await page.reload();
    await page.locator('main h1').first().waitFor();
    await page.waitForTimeout(1500);
    check('CA-40 no toast after reload', (await page.locator('[data-sonner-toast]').count()) === 0);
    check('CA-40 no notice text after reload', (await page.getByText('Tarefa Agendar reunião criada').count()) === 0);
    for (const [path, text] of [
      [`/tasks/${id}?notice=action-refused&problem=email_unverified`, 'Confirme seu email para mudar as tarefas.'],
      ['/tasks?notice=task-gone', 'A tarefa não existe mais.'],
    ]) {
      await page.goto(`${BASE}${path}`);
      const alert = page.locator('main').getByRole('alert').filter({ visible: true });
      await alert.waitFor();
      await page.waitForTimeout(1500);
      console.log(path, '→ alert:', JSON.stringify(await alert.innerText()), 'URL:', page.url());
      check(`CA-42 ${path}: alert in content`, (await alert.innerText()).includes(text));
      check(`CA-42 ${path}: no toast`, (await page.locator('[data-sonner-toast]').count()) === 0);
      check(`CA-42 ${path}: notice stays in URL`, /notice=/.test(page.url()));
    }
    await page.screenshot({ path: `${OUT}/ca42-task-gone.png` });
  } else if (which === 'nojs') {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await login(page);
    await page.goto(`${BASE}/account`);
    await page.getByLabel('Nome', { exact: true }).fill('Ana Souza');
    await page.locator('main').getByRole('button', { name: 'Salvar' }).click();
    await page.waitForURL(/notice=profile-saved/);
    const status = page.locator('main').getByRole('status');
    console.log('URL:', page.url());
    console.log('main status:', JSON.stringify(await status.allInnerTexts()));
    check('CA-41 URL keeps notice', page.url().endsWith('/account?notice=profile-saved'));
    check('CA-41 "Perfil salvo" in content', (await status.allInnerTexts()).some((t) => t.trim() === 'Perfil salvo'));
    check('CA-41 no toast', (await page.locator('[data-sonner-toast]').count()) === 0);
    await page.screenshot({ path: `${OUT}/ca41-nojs.png` });
  }
} finally {
  await browser.close();
}
process.exit(ok ? 0 : 1);
