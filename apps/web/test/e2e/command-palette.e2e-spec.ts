import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  activeOrganization,
  addMember,
  ANA,
  BIA,
  createOrganization,
  createTask,
  main,
  openTasks,
  readAuth,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  signInWithoutJavaScript,
  signUpWithoutOrganization,
  storeTheme,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async ({ page }) => {
  await setApiState('ok');
  await resetAuth();
  await page.setViewportSize({ width: 1440, height: 900 });
});

const ACME = FAKE_ORGANIZATION.id;
const FIELD = 'Buscar tarefas, pessoas ou ações…';

const paletteButton = (page: Page) =>
  sidebar(page).getByRole('button', { name: 'Buscar…' });
const palette = (page: Page) =>
  page.getByRole('dialog', { name: 'Paleta de comandos' });
const paletteField = (page: Page) =>
  palette(page).getByRole('combobox', { name: FIELD });
const group = (page: Page, name: string) =>
  palette(page).getByRole('group', { name, exact: true });
const option = (page: Page, name: string) =>
  palette(page).getByRole('option', { name, exact: true });
const shortcutsDialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Atalhos do teclado' });
const searchField = (page: Page) =>
  main(page).getByRole('searchbox', { name: 'Buscar tarefas' });

/** Opens the list of the tasks, with one: without, it has no search. */
async function openTasksWithSearch(page: Page) {
  await createTask({ title: 'Agendar reunião' });
  await openTasks(page);
}

/**
 * Waits for the shortcuts: the listener of the keyboard is in a boundary of
 * its own, which may hydrate after the button of the sidebar. Until it
 * does, a key does nothing: presses ? until the list of the shortcuts
 * opens, then closes it. The focus must be out of every field.
 */
async function waitForShortcuts(page: Page) {
  await expect(paletteButton(page)).toBeVisible();
  await expect(async () => {
    await page.keyboard.press('?');
    await expect(shortcutsDialog(page)).toBeVisible({ timeout: 500 });
  }).toPass();
  await page.keyboard.press('Escape');
  await expect(shortcutsDialog(page)).toBeHidden();
}

/** Opens the palette by the keyboard, with the focus where it is. */
async function openPalette(page: Page) {
  await waitForShortcuts(page);
  await page.keyboard.press('Control+k');
  await expect(paletteField(page)).toBeFocused();
}

/** Takes the focus out of every field: on the `<body>`. */
const blur = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

/** Expects the options of `list`, by their names, in this order. */
async function expectOptions(list: Locator, names: string[]) {
  const options = list.getByRole('option');
  await expect(options).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(options.nth(index)).toHaveAccessibleName(name);
  }
}

/**
 * The searches the fake API received for the tasks of an organization: the
 * list of them, and not its counts, which the card of the getting started
 * also reads.
 */
const taskRequests = async () =>
  (await readAuth()).requests.filter(({ path }) =>
    /^\/api\/v1\/organizations\/[^/]+\/tasks$/.test(path),
  );

test.describe('the command palette', () => {
  test('CA-43: Control+K or Meta+K opens the palette, with the focus in its field', async ({
    page,
  }) => {
    await signIn(page);
    await openTasksWithSearch(page);
    await waitForShortcuts(page);

    await page.keyboard.press('Control+k');
    await expect(palette(page)).toBeVisible();
    await expect(paletteField(page)).toBeFocused();
    await expect(paletteField(page)).toHaveAttribute('placeholder', FIELD);
    await page.keyboard.press('Escape');
    await expect(palette(page)).toBeHidden();

    await page.keyboard.press('Meta+k');
    await expect(paletteField(page)).toBeFocused();
    // Again, it closes.
    await page.keyboard.press('Control+k');
    await expect(palette(page)).toBeHidden();

    // Also from a field.
    await searchField(page).focus();
    await page.keyboard.press('Control+k');
    await expect(paletteField(page)).toBeFocused();
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`CA-43: the palette open passes axe, in the ${theme} theme`, async ({
      page,
    }) => {
      await storeTheme(page, theme);
      await signIn(page);
      await openTasks(page);
      await openPalette(page);
      await expect(group(page, 'Ações').getByRole('option')).toHaveCount(6);

      expect(await violationsOf(page)).toEqual([]);
    });
  }

  for (const [system, platform, shortcut] of [
    ['macOS', 'MacIntel', '⌘K'],
    ['other systems', 'Win32', 'Ctrl+K'],
  ] as const) {
    test(`CA-44: the button of the sidebar shows its whole label and the shortcut, on ${system}`, async ({
      page,
    }) => {
      await page.addInitScript((value) => {
        Object.defineProperty(navigator, 'platform', { get: () => value });
      }, platform);
      await signIn(page);

      const button = paletteButton(page);
      await expect(button.locator('kbd')).toHaveText(shortcut);
      // The label, short to fit whole next to the shortcut.
      const label = button.getByText('Buscar…');
      expect(
        await label.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true);
      const box = (await button.boundingBox())!;
      const kbd = (await button.locator('kbd').boundingBox())!;
      expect(kbd.x + kbd.width).toBeLessThanOrEqual(box.x + box.width);
    });
  }

  test('CA-44: Esc closes the palette and gives the focus back to who opened it', async ({
    page,
  }) => {
    await signIn(page);
    await openTasksWithSearch(page);
    await waitForShortcuts(page);

    await paletteButton(page).click();
    await expect(paletteField(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(palette(page)).toBeHidden();
    await expect(paletteButton(page)).toBeFocused();

    await searchField(page).focus();
    await page.keyboard.press('Control+k');
    await expect(paletteField(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(palette(page)).toBeHidden();
    await expect(searchField(page)).toBeFocused();
  });

  test('CA-45: without text, the pages and the actions of an owner', async ({
    page,
  }) => {
    await signIn(page);
    await page.goto('/');
    await openPalette(page);

    await expectOptions(group(page, 'Ir para'), [
      'Início',
      'Tarefas',
      'Membros',
      'Convites',
      'Conta',
    ]);
    await expectOptions(group(page, 'Ações'), [
      'Nova tarefa',
      'Convidar pessoa',
      'Trocar de organização…',
      'Tema: Claro',
      'Tema: Escuro',
      'Tema: Sistema',
    ]);
    await expect(group(page, 'Tarefas')).toHaveCount(0);
    await expect(option(page, 'Início')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await expect(option(page, 'Membros')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(`/organizations/${ACME}/members`);
    await expect(palette(page)).toBeHidden();
  });

  test('CA-46: a member sees neither Convites nor Convidar pessoa', async ({
    page,
  }) => {
    await addMember(ACME, BIA, 'member');
    await signIn(page, BIA);
    await page.goto('/');
    await openPalette(page);

    await expectOptions(group(page, 'Ir para'), [
      'Início',
      'Tarefas',
      'Membros',
      'Conta',
    ]);
    await expectOptions(group(page, 'Ações'), [
      'Nova tarefa',
      'Trocar de organização…',
      'Tema: Claro',
      'Tema: Escuro',
      'Tema: Sistema',
    ]);
  });

  test('CA-47: a search shows only the tasks with the text, and Enter opens one', async ({
    page,
  }) => {
    const contract = await createTask({
      title: 'Revisar contrato do fornecedor de logística',
      status: 'doing',
    });
    await createTask({ title: 'Agendar reunião' });
    await signIn(page);
    await page.goto('/');
    await openPalette(page);

    await page.keyboard.type('contr');

    const tasks = group(page, 'Tarefas');
    await expect(tasks.getByRole('option')).toHaveCount(1);
    await expect(tasks.getByRole('option')).toHaveAccessibleName(
      'Revisar contrato do fornecedor de logística Em andamento',
    );
    await expect(group(page, 'Ir para')).toHaveCount(0);
    await expect(group(page, 'Ações')).toHaveCount(0);
    await expect(tasks.getByRole('option')).toHaveAttribute(
      'aria-selected',
      'true',
    );

    await page.keyboard.press('Enter');

    await expect(page).toHaveURL(`/tasks/${contract.id}`);
    await expect(
      main(page).getByRole('heading', {
        level: 1,
        name: 'Revisar contrato do fornecedor de logística',
      }),
    ).toBeVisible();
  });

  test('CA-48: at most five tasks', async ({ page }) => {
    for (let n = 1; n <= 7; n++) {
      await createTask({ title: `Relatório ${n}` });
    }
    await createTask({ title: 'Agendar reunião' });
    await signIn(page);
    await page.goto('/');
    await openPalette(page);

    await page.keyboard.type('relatório');

    await expect(group(page, 'Tarefas').getByRole('option')).toHaveCount(5);
  });

  test('CA-49: switches the active organization', async ({ page }) => {
    await createOrganization('Cliente Beta', [{ email: ANA, role: 'owner' }]);
    await signIn(page);
    await page.goto('/');
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Acme',
    );
    await openPalette(page);

    await option(page, 'Trocar de organização…').click();

    const list = group(page, 'Trocar de organização');
    await expectOptions(list, ['Acme, ativa', 'Cliente Beta']);
    await expect(paletteField(page)).toHaveValue('');
    await expect(paletteField(page)).toBeFocused();
    await expect(option(page, 'Acme, ativa')).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await option(page, 'Cliente Beta').click();

    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Cliente Beta',
    );
    await expect(palette(page)).toBeHidden();
    await expect(page).toHaveURL('/');
  });

  test('CA-49: from the page of a task, the switch goes to the list', async ({
    page,
  }) => {
    await createOrganization('Cliente Beta', [{ email: ANA, role: 'owner' }]);
    const task = await createTask({ title: 'Revisar contrato' });
    await signIn(page);
    await page.goto(`/tasks/${task.id}`);
    await openPalette(page);

    await option(page, 'Trocar de organização…').click();
    await option(page, 'Cliente Beta').click();

    await expect(page).toHaveURL('/tasks');
    await expect(activeOrganization(page)).toHaveAccessibleName(
      'Organização ativa: Cliente Beta',
    );
  });

  test('CA-50: Tema: Escuro puts the dark theme on and keeps it', async ({
    page,
  }) => {
    await storeTheme(page, 'light');
    await signIn(page);
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/\blight\b/);
    await openPalette(page);

    await option(page, 'Tema: Escuro').click();

    await expect(page.locator('html')).toHaveClass(/\bdark\b/);
    await expect(page.locator('html')).not.toHaveClass(/\blight\b/);
    expect(await page.evaluate(() => localStorage.getItem('theme'))).toBe(
      'dark',
    );
    await expect(palette(page)).toBeHidden();
  });

  test('CA-51: without an organization, no pages of one and no search of tasks', async ({
    page,
  }) => {
    await signUpWithoutOrganization(page);
    await openPalette(page);

    await expectOptions(group(page, 'Ir para'), ['Início', 'Conta']);
    await expectOptions(group(page, 'Ações'), [
      'Tema: Claro',
      'Tema: Escuro',
      'Tema: Sistema',
    ]);

    await page.keyboard.type('contr');

    await expect(
      palette(page).getByRole('listbox').getByText('Nenhum resultado.'),
    ).toBeVisible();
    // Told to a screen reader too.
    await expect(palette(page).getByRole('status')).toHaveText(
      'Nenhum resultado.',
    );
    await expect(group(page, 'Tarefas')).toHaveCount(0);
    await expect(palette(page).getByRole('option')).toHaveCount(0);
    expect(await taskRequests()).toEqual([]);
  });

  test('CA-52: C opens a new task, but not with Control or Alt', async ({
    page,
  }) => {
    await signIn(page);
    await openTasks(page);
    await waitForShortcuts(page);
    await blur(page);

    await page.keyboard.press('Control+c');
    await page.keyboard.press('Alt+c');
    // The keys after them still run: had they changed the page, it would
    // show now.
    await page.keyboard.press('?');
    await expect(shortcutsDialog(page)).toBeVisible();
    await expect(page).toHaveURL('/tasks');
    await page.keyboard.press('Escape');
    await expect(shortcutsDialog(page)).toBeHidden();
    await blur(page);

    await page.keyboard.press('c');

    await expect(page).toHaveURL('/tasks/new');
  });

  test('CA-53: C and ? go into a field', async ({ page }) => {
    await signIn(page);
    await openTasksWithSearch(page);
    await waitForShortcuts(page);
    await searchField(page).focus();

    await page.keyboard.type('c?');

    await expect(searchField(page)).toHaveValue('c?');
    await expect(shortcutsDialog(page)).toHaveCount(0);
    // The keys after them still run: had C changed the page, it would show.
    await blur(page);
    await page.keyboard.press('?');
    await expect(shortcutsDialog(page)).toBeVisible();
    await expect(page).toHaveURL('/tasks');
  });

  test('CA-54: ? lists the shortcuts', async ({ page }) => {
    await signIn(page);
    await openTasks(page);
    await waitForShortcuts(page);
    await blur(page);

    await page.keyboard.press('?');

    const dialog = shortcutsDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('dt')).toHaveText([
      'Abrir a paleta de comandos',
      'Nova tarefa',
      'Mostrar os atalhos',
      'Recolher o menu lateral',
    ]);
    const keys = dialog.locator('dd');
    await expect(keys.nth(0).locator('kbd')).toHaveText(['⌘K', 'Ctrl+K']);
    await expect(keys.nth(1).locator('kbd')).toHaveText(['C']);
    await expect(keys.nth(2).locator('kbd')).toHaveText(['?']);
    await expect(keys.nth(3).locator('kbd')).toHaveText(['⌘B', 'Ctrl+B']);
    expect(await violationsOf(page)).toEqual([]);

    await dialog.getByRole('button', { name: 'Fechar' }).click();
    await expect(dialog).toBeHidden();
  });

  test('opens and closes without animation with reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await signIn(page);
    await openTasks(page);
    await openPalette(page);
    const animation = (dialog: Locator) =>
      dialog.evaluate((element) => getComputedStyle(element).animationName);

    expect(await animation(palette(page))).toBe('none');
    await page.keyboard.press('Escape');
    await blur(page);
    await page.keyboard.press('?');
    expect(await animation(shortcutsDialog(page))).toBe('none');
  });

  test('on the phone, the button of the menu opens the palette, and Esc goes back to the menu button', async ({
    page,
  }) => {
    await signIn(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const menuButton = page
      .getByRole('banner')
      .getByRole('button', { name: 'Abrir menu' });
    await menuButton.click();
    const button = page
      .getByRole('dialog', { name: 'Menu lateral' })
      .getByRole('button', { name: 'Buscar…' });

    await button.click();

    await expect(paletteField(page)).toBeFocused();
    const box = (await palette(page).boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(16);
    expect(box.x + box.width).toBeLessThanOrEqual(390 - 16);
    await page.keyboard.press('Escape');
    await expect(palette(page)).toBeHidden();
    await expect(menuButton).toBeFocused();
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('has no button of the palette', async ({ page }) => {
    await signInWithoutJavaScript(page);
    await page.goto('/tasks');

    // The sidebar is there, with its links: only the button is not.
    await expect(
      sidebar(page).getByRole('link', { name: 'Tarefas' }),
    ).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Buscar…' }),
    ).toHaveCount(0);
  });
});
