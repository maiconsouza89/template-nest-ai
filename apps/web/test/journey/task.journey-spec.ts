import { expect, type Page, test } from '@playwright/test';
import { ANA, chooseOption, field, main, successToast } from '../e2e/support';
import { emptyStack, signUpAndConfirm } from './support';

test.beforeEach(emptyStack);

const TITLE = 'Escrever o relatório';

/** The status in the summary of the task to read. */
const status = (page: Page) =>
  main(page).locator('dt', { hasText: 'Status' }).locator('+ dd');

test('CA-25: creates a task and marks it as done', async ({ page }) => {
  await signUpAndConfirm(page, ANA, 'Ana Souza');
  await page.goto('/tasks/new');
  await field(page, 'Título').fill(TITLE);
  await main(page).getByRole('button', { name: 'Criar tarefa' }).click();

  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(TITLE);
  await expect(status(page)).toHaveText('A fazer');
  await main(page).getByRole('link', { name: 'Editar', exact: true }).click();
  await chooseOption(page, 'Status', 'Concluída');
  await main(page).getByRole('button', { name: 'Salvar', exact: true }).click();

  await expect(successToast(page)).toHaveText('Tarefa salva');
  await expect(status(page)).toHaveText('Concluída');

  await page.goto('/tasks');
  await page.reload();
  const row = main(page).getByRole('row').filter({ hasText: TITLE });
  await expect(row).toContainText('Concluída');
});
