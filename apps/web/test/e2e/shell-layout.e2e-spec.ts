import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  ANA,
  createOrganization,
  createTask,
  main,
  resetAuth,
  setApiState,
  sidebar,
  signIn,
  storeTheme,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const DESKTOP = { width: 1440, height: 900 };

test.beforeEach(async ({ page }) => {
  await setApiState('ok');
  await resetAuth();
  await page.setViewportSize(DESKTOP);
});

test.afterAll(() => setApiState('ok'));

const CONTRACT = 'Revisar contrato do fornecedor de logística';

// The bar of the page, inside the panel, and its parts.
const pageBar = (page: Page) => main(page).locator('[data-slot="page-bar"]');
const trail = (page: Page) =>
  main(page).getByRole('navigation', { name: 'Trilha de navegação' });
const crumbs = (page: Page) => trail(page).getByRole('listitem');
const currentCrumb = (page: Page) =>
  trail(page).locator('[aria-current="page"]');

/** The box of `locator` in the page. */
async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  return box as NonNullable<typeof box>;
}

/** The background `locator` is painted with, as the browser computes it. */
const backgroundOf = (locator: Locator) =>
  locator.evaluate((element) => getComputedStyle(element).backgroundColor);

/**
 * The background an element painted with the token `token` of globals.css
 * gets, in the theme of the page.
 */
const tokenColor = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, token);

/** Opens the tasks of Acme, up to the list. */
async function openTasks(page: Page) {
  await page.goto('/tasks');
  await expect(
    main(page).getByRole('heading', { level: 1, name: 'Tarefas da Acme' }),
  ).toBeVisible();
}

/** Opens the page of the task of `id`, up to its title. */
async function openTask(page: Page, id: string, title: string) {
  await page.goto(`/tasks/${id}`);
  await expect(
    main(page).getByRole('heading', { level: 1, name: title }),
  ).toBeVisible();
}

test.describe('the frame and the panel', () => {
  test('CA-01 the content is in a panel apart from the frame', async ({
    page,
  }) => {
    await createTask({ title: CONTRACT });
    await signIn(page);

    await openTasks(page);

    const panel = await boxOf(main(page));
    const height = await page.evaluate(
      () => document.documentElement.scrollHeight,
    );
    expect(panel.y).toBe(8);
    expect(panel.x + panel.width).toBe(DESKTOP.width - 8);
    expect(panel.y + panel.height).toBe(height - 8);
    // 8px from the sidebar, open.
    const menu = await boxOf(
      sidebar(page).locator('[data-slot="sidebar-inner"]'),
    );
    expect(panel.x - (menu.x + menu.width)).toBe(8);
    const style = await main(page).evaluate((element) => {
      const { borderTopWidth, borderLeftWidth, borderTopLeftRadius } =
        getComputedStyle(element);
      return { borderTopWidth, borderLeftWidth, borderTopLeftRadius };
    });
    expect(style).toEqual({
      borderTopWidth: '1px',
      borderLeftWidth: '1px',
      borderTopLeftRadius: '12px',
    });
  });

  for (const { id, theme, name, frame, panel } of [
    {
      id: 'CA-21',
      theme: 'dark',
      name: 'Escuro',
      frame: '--background',
      panel: '--card',
    },
    {
      id: 'CA-22',
      theme: 'light',
      name: 'Claro',
      frame: '--sidebar',
      panel: '--background',
    },
  ] as const) {
    test(`${id} the frame and the panel in the theme ${name}`, async ({
      page,
    }) => {
      await storeTheme(page, theme);
      await signIn(page);

      await openTasks(page);

      const wrapper = page.locator('[data-slot="sidebar-wrapper"]');
      const colors = {
        frame: await backgroundOf(wrapper),
        panel: await backgroundOf(main(page)),
      };
      expect(colors).toEqual({
        frame: await tokenColor(page, frame),
        panel: await tokenColor(page, panel),
      });
      // The two differ, and the sidebar has no color of its own: the
      // frame shows through it.
      expect(colors.frame).not.toBe(colors.panel);
      expect(
        await backgroundOf(
          sidebar(page).locator('[data-slot="sidebar-inner"]'),
        ),
      ).toBe('rgba(0, 0, 0, 0)');
    });
  }
});

test.describe('the bar of the page', () => {
  test('CA-02 the breadcrumb of the list of tasks', async ({ page }) => {
    await createTask({ title: CONTRACT });
    await signIn(page);

    await openTasks(page);

    await expect(crumbs(page)).toHaveText(['Tarefas']);
    await expect(currentCrumb(page)).toHaveText('Tarefas');
    // "Nova tarefa" in the bar, and nowhere else.
    await expect(page.getByRole('link', { name: 'Nova tarefa' })).toHaveCount(
      1,
    );
    await expect(
      pageBar(page).getByRole('link', { name: 'Nova tarefa' }),
    ).toBeVisible();
  });

  test('CA-03 the breadcrumb of the page of a task', async ({ page }) => {
    const { id } = await createTask({ title: CONTRACT });
    await signIn(page);

    await openTask(page, id, CONTRACT);

    await expect(crumbs(page)).toHaveText(['Tarefas', CONTRACT]);
    await expect(
      trail(page).getByRole('link', { name: 'Tarefas', exact: true }),
    ).toHaveAttribute('href', '/tasks');
    await expect(currentCrumb(page)).toHaveText(CONTRACT);
    await expect(
      page.getByRole('link', { name: 'Voltar às tarefas' }),
    ).toHaveCount(0);
    await expect(
      pageBar(page).getByRole('link', { name: 'Editar' }),
    ).toBeVisible();
    await expect(
      pageBar(page).getByRole('button', { name: 'Excluir' }),
    ).toBeVisible();
  });

  test('CA-04 the breadcrumb of the area of an organization', async ({
    page,
  }) => {
    const acme = await createOrganization('Acme Ltda', [
      { email: ANA, role: 'owner' },
    ]);
    await signIn(page);

    await page.goto(`/organizations/${acme}/members`);

    await expect(crumbs(page)).toHaveText([
      'Organizações',
      'Acme Ltda',
      'Membros',
    ]);
    await expect(
      trail(page).getByRole('link', { name: 'Organizações' }),
    ).toHaveAttribute('href', '/organizations');
    await expect(
      trail(page).getByRole('link', { name: 'Acme Ltda' }),
    ).toHaveAttribute('href', `/organizations/${acme}`);
    await expect(currentCrumb(page)).toHaveText('Membros');
  });

  test('CA-05 the breadcrumb of the account', async ({ page }) => {
    await signIn(page);

    await page.goto('/account/security');

    await expect(crumbs(page)).toHaveText(['Conta', 'Segurança']);
    await expect(currentCrumb(page)).toHaveText('Segurança');
  });

  test('CA-06 a long title in the breadcrumb', async ({ page }) => {
    const title = `Revisar o contrato ${'de logística '.repeat(20)}`
      .slice(0, 200)
      .trimEnd()
      .padEnd(200, 'x');
    expect(title).toHaveLength(200);
    const { id } = await createTask({ title });
    await page.setViewportSize({ width: 1280, height: 900 });
    await signIn(page);

    await openTask(page, id, title);

    const last = currentCrumb(page);
    // The whole title is its name.
    await expect(
      trail(page).getByRole('link', { name: title, exact: true }),
    ).toHaveAttribute('aria-current', 'page');
    const shape = await last.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        whiteSpace: style.whiteSpace,
        textOverflow: style.textOverflow,
        cut: element.scrollWidth > element.clientWidth,
        lines: Math.round(
          element.getBoundingClientRect().height /
            Number.parseFloat(style.lineHeight),
        ),
      };
    });
    expect(shape).toEqual({
      whiteSpace: 'nowrap',
      textOverflow: 'ellipsis',
      cut: true,
      lines: 1,
    });
    // Only the title is cut: the section shows whole, as in the frame.
    const section = trail(page).getByRole('link', {
      name: 'Tarefas',
      exact: true,
    });
    expect(
      await section.evaluate((element) => ({
        text: element.textContent,
        cut: element.scrollWidth > element.clientWidth,
      })),
    ).toEqual({ text: 'Tarefas', cut: false });
    // The actions still fit in the bar.
    await expect(
      pageBar(page).getByRole('button', { name: 'Excluir' }),
    ).toBeInViewport({ ratio: 1 });
  });
});

test.describe('the width of the content', () => {
  test('CA-08 a narrow form on the computer', async ({ page }) => {
    await signIn(page);

    await page.goto('/tasks/new');
    await expect(
      main(page).getByRole('heading', { level: 1, name: 'Nova tarefa' }),
    ).toBeVisible();

    const column = await boxOf(
      main(page).locator('[data-slot="page-body"] > div'),
    );
    expect(column.width).toBeLessThanOrEqual(760);
    // As wide as it may be: the panel has room for more.
    expect(column.width).toBe(760);
  });
});

test.describe('accessibility', () => {
  for (const { theme, name } of [
    { theme: 'light', name: 'Claro' },
    { theme: 'dark', name: 'Escuro' },
  ] as const) {
    test(`the page of a task has no violations: ${name}`, async ({ page }) => {
      const { id } = await createTask({ title: CONTRACT });
      await storeTheme(page, theme);
      await signIn(page);

      await openTask(page, id, CONTRACT);
      expect(await violationsOf(page)).toEqual([]);
    });
  }

  // In the light theme, `tasks-layout.e2e-spec.ts` reads it.
  test('the list has no violations: Escuro', async ({ page }) => {
    await createTask({ title: CONTRACT });
    await storeTheme(page, 'dark');
    await signIn(page);

    await openTasks(page);

    expect(await violationsOf(page)).toEqual([]);
  });
});
