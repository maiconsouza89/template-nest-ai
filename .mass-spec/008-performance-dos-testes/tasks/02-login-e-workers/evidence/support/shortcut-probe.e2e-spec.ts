// Sonda do verificador (CA-06, CA-07): mostra os cookies, o que a API falsa
// recebeu e a tela, sem usar as asserções da entrega. Copiada para uma
// worktree descartável por shortcut_probe.sh.
import { test } from '@playwright/test';
import { ANA, createOrganization, requestsTo, resetAuth, setApiState, signIn, signInWithForm } from './support';

test('probe', async ({ browser }) => {
  await setApiState('ok');
  await resetAuth();
  const cookies: Record<string, unknown[]> = {};
  for (const [name, enter] of [['atalho', signIn], ['formulário', signInWithForm]] as const) {
    const context = await browser.newContext();
    const page = await context.newPage();
    await enter(page);
    await page.goto('/account');
    await page.getByRole('complementary').getByText(ANA).waitFor();
    console.log(`[${name}] POST de login recebidos pela API falsa até aqui:`, (await requestsTo('/api/v1/auth/login')).length);
    cookies[name] = (await context.cookies()).map(({ value, expires, ...rest }) => ({ ...rest, tamanho: value.length, dias: Math.round((expires - Date.now() / 1000) / 864) / 100 })).sort((a, b) => a.name.localeCompare(b.name));
    console.log(`[${name}]`, JSON.stringify(cookies[name], null, 1));
    await context.close();
  }
  console.log('cookies iguais:', JSON.stringify(cookies['atalho']) === JSON.stringify(cookies['formulário']));

  await resetAuth();
  await createOrganization('Globex', [{ email: ANA, role: 'member' }]);
  const page = await (await browser.newContext()).newPage();
  await signIn(page);
  await page.goto('/tasks');
  // Depois do Skeleton: com o menu e a lista na tela, e a rede parada.
  await page.getByRole('heading', { level: 1, name: /Tarefas da/ }).waitFor();
  await page.waitForLoadState('networkidle');
  console.log('[várias organizações]', await page.getByRole('button', { name: /^Organização ativa/ }).evaluateAll((all) => all.map((one) => one.getAttribute('aria-label') ?? one.textContent)), 'título:', await page.getByRole('heading', { level: 1 }).allTextContents(), 'diálogos:', await page.getByRole('dialog').count());
  await page.screenshot({ path: process.env.PLAYWRIGHT_PROBE_SHOT });
});
