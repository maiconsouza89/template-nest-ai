import { expect, test } from '@playwright/test';
import { CARLA, field, main } from '../e2e/support';
import { emptyStack, signUpAndConfirm } from './support';

test.beforeEach(emptyStack);

test('CA-23: signs up and confirms the email by its link', async ({ page }) => {
  await signUpAndConfirm(page, CARLA, 'Carla Dias');

  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(
    'Organização',
  );
  await expect(field(page, 'Nome da organização')).toHaveValue(
    'Minha organização',
  );

  await page.goto('/account');
  await expect(main(page)).toContainText(CARLA);
  await expect(
    main(page).getByText('Email não verificado', { exact: true }),
  ).toHaveCount(0);
});
