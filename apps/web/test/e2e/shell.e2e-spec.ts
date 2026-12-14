import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  createTask,
  mainNav,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  signUp,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const DESKTOP = { width: 1440, height: 900 };

const navLink = (page: Page, name: string) =>
  mainNav(page).getByRole('link', { name, exact: true });

/**
 * Opens the tasks, up to the navigation read from the session: until then,
 * its fallback links "Organização" to the list and marks no section.
 */
async function openTasks(page: Page) {
  await page.goto('/tasks');
  await expect(navLink(page, 'Tarefas')).toHaveAttribute(
    'aria-current',
    'page',
  );
}

test.describe('the shell', () => {
  test('CA-01 page with a session opens in the shell', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await signIn(page);

    await page.goto('/tasks');

    await expect(mainNav(page).getByRole('link')).toHaveText([
      'Início',
      'Tarefas',
      'Organização',
    ]);
    await expect(sidebar(page)).toContainText('Acme');
  });

  test('CA-02 marks the section of the page', async ({ page }) => {
    const { id } = await createTask({ title: 'Revisar o contrato' });
    await signIn(page);

    await page.goto(`/tasks/${id}`);

    await expect(navLink(page, 'Tarefas')).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(navLink(page, 'Início')).not.toHaveAttribute('aria-current');
    await expect(navLink(page, 'Organização')).not.toHaveAttribute(
      'aria-current',
    );
  });

  test('CA-03 Organização goes to the active organization', async ({
    page,
  }) => {
    await signIn(page);
    await openTasks(page);

    await navLink(page, 'Organização').click();

    await expect(page).toHaveURL(`/organizations/${FAKE_ORGANIZATION.id}`);
    await expect(navLink(page, 'Organização')).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('CA-07 Organização without an active organization', async ({ page }) => {
    // The plain sign-up of the fake API makes no organization.
    await signUp(page);
    await openTasks(page);

    await navLink(page, 'Organização').click();

    await expect(page).toHaveURL('/organizations');
  });

  test('CA-20 pages outside the shell', async ({ page }) => {
    for (const path of ['/login', '/register', '/forgot-password', '/health']) {
      await page.goto(path);

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(mainNav(page)).toHaveCount(0);
      await expect(sidebar(page)).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Sair' })).toHaveCount(0);
    }
  });

  test('the shell, the login and the missing page have no violations', async ({
    page,
  }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('/login');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);

    await signIn(page);
    // Without a session, the proxy sends an unknown path to the login.
    await page.goto('/nao-existe');
    await expect(
      page.getByRole('heading', { name: 'Página não encontrada' }),
    ).toBeVisible();
    await expect(sidebar(page)).toHaveCount(0);
    expect(await violationsOf(page)).toEqual([]);

    for (const path of ['/', '/tasks']) {
      await page.goto(path);
      await expect(sidebar(page)).toContainText('Acme');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await violationsOf(page)).toEqual([]);
    }
  });
});
