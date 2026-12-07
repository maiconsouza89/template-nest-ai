import { expect, type Page, test } from '@playwright/test';
import type { FakeApiState } from '../fake-api';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

async function setApiState(state: FakeApiState): Promise<void> {
  const response = await fetch(`${process.env.FAKE_API_URL}/__state`, {
    method: 'POST',
    body: JSON.stringify({ state }),
  });
  expect(response.ok).toBe(true);
}

// With Cache Components, the previous page stays hidden in the DOM after a
// navigation in the browser: only match what is visible.
const visibleText = (page: Page, text: string) =>
  page.getByText(text, { exact: true }).filter({ visible: true });

test.afterAll(() => setApiState('ok'));

test('the home page links to the health page', async ({ page }) => {
  await setApiState('ok');
  await page.goto('/');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Template Nest AI' }),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Ver a saúde da API' }).click();

  await expect(page).toHaveURL('/health');
  await expect(visibleText(page, 'API no ar')).toBeVisible();
});

test('shows the API and the database up', async ({ page }) => {
  await setApiState('ok');

  await page.goto('/health');

  await expect(visibleText(page, 'API no ar')).toBeVisible();
  await expect(visibleText(page, 'Banco de dados no ar')).toBeVisible();
});

test('shows the database down', async ({ page }) => {
  await setApiState('database-down');

  await page.goto('/health');

  await expect(visibleText(page, 'API no ar')).toBeVisible();
  await expect(visibleText(page, 'Banco de dados fora do ar')).toBeVisible();
});

test('shows the API unavailable, with a 200, when it is offline', async ({
  page,
}) => {
  await setApiState('offline');

  const response = await page.goto('/health');

  expect(response?.status()).toBe(200);
  await expect(visibleText(page, 'API indisponível')).toBeVisible();
});
