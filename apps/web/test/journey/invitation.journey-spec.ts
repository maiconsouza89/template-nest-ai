import { expect, type Page, test } from '@playwright/test';
import {
  accountName,
  ANA,
  EDU,
  EDU_PASSWORD,
  field,
  inviteFromDialog,
  main,
  password,
  signUpSubmit,
  visibleText,
} from '../e2e/support';
import { linkEmailedTo } from './mailbox';
import { emptyStack, signUpAndConfirm } from './support';

test.beforeEach(emptyStack);

const memberRow = (page: Page, email: string) =>
  main(page).getByRole('table').getByRole('row').filter({ hasText: email });

test('CA-24: invites a person, who signs up by the link and joins', async ({
  page,
  browser,
}) => {
  await signUpAndConfirm(page, ANA, 'Ana Souza');
  await field(page, 'Nome da organização').fill('Acme');
  await main(page).getByRole('button', { name: 'Continuar' }).click();
  await page.waitForURL('/getting-started?step=invitations');
  await page.goto('/organizations');
  await main(page).getByRole('link', { name: 'Acme', exact: true }).click();
  await main(page).getByRole('link', { name: 'Membros', exact: true }).click();
  await expect(memberRow(page, ANA)).toBeVisible();
  await expect(memberRow(page, EDU)).toHaveCount(0);
  const membersTab = page.url();

  const dialog = await inviteFromDialog(page, EDU);
  await expect(dialog).toBeHidden();

  // Edu is in a browser of his own, without the session of Ana.
  const invited = await (await browser.newContext()).newPage();
  await invited.goto(await linkEmailedTo(EDU));
  await main(invited).getByRole('link', { name: 'Criar conta' }).click();
  await accountName(invited).fill('Edu Lima');
  await password(invited).fill(EDU_PASSWORD);
  await signUpSubmit(invited).click();

  await expect(visibleText(invited, 'Você entrou na Acme')).toBeVisible();
  await page.goto(membersTab);
  await expect(memberRow(page, EDU)).toBeVisible();
});
