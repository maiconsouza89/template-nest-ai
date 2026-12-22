import { expect, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/04-tarefas-lista/apps/web/test/fake-api';
import { addMember, BIA, createTask, inDays, nameAccount, resetAuth, setApiState, signIn } from '/home/ubuntu/projects/pessoal/template-nest-ai.worktrees/007-layout-moderno/04-tarefas-lista/apps/web/test/e2e/support';
const OUT = '/tmp/claude-1000/s/995038686042/scratchpad/probe/out';
test.describe.configure({ mode: 'serial' });
const log = (k: string, v: unknown) => console.log(`PROBE ${k}: ${JSON.stringify(v)}`);
for (const target of ['badge', 'due', 'avatar'] as const) {
  test(`phone tap ${target}`, async ({ page }) => {
    await setApiState('ok'); await resetAuth();
    await nameAccount(BIA, 'Bruno Lima');
    await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
    await createTask({ title: 'Preparar relatório mensal de vendas com gráficos', status: 'doing' });
    const { id } = await createTask({ title: 'Agendar reunião', assignee: BIA, dueAt: inDays(30) });
    await signIn(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/tasks');
    const main = page.getByRole('main');
    await expect(main.getByRole('heading', { level: 1, name: 'Tarefas da Acme' })).toBeVisible();
    const item = main.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'Agendar reunião' }) });
    const el = target === 'badge' ? item.locator('[data-slot=badge]') : target === 'due' ? item.locator('time, [data-slot=task-due]').first() : item.locator('[data-slot=avatar]');
    const b = (await el.boundingBox())!;
    log(`${target}.box`, b);
    await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
    await page.waitForTimeout(1500);
    log(`${target}.opened`, new URL(page.url()).pathname === `/tasks/${id}`);
    expect(new URL(page.url()).pathname).toBe(`/tasks/${id}`);
  });
}
