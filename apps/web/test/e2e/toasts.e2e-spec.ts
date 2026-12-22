import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  createTask,
  field,
  main,
  noticeToast,
  readTasks,
  resetAuth,
  setApiState,
  signIn,
  signInWithoutJavaScript,
  storeTheme,
  toasts,
  violationsOf,
  visibleText,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

// The window of the frame `tasks / toast / 1440`.
test.use({ viewport: { width: 1440, height: 900 } });

const CREATED = 'Tarefa Agendar reunião criada';

/** The box of `locator` once it stops moving: the toast slides in. */
async function settledBox(locator: Locator) {
  let last = '';
  await expect
    .poll(async () => {
      const box = JSON.stringify(await locator.boundingBox());
      const settled = box === last;
      last = box;
      return settled;
    })
    .toBe(true);
  return JSON.parse(last) as {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

/** Signs ana in and creates "Agendar reunião" through the form. */
async function createThroughForm(page: Page) {
  await signIn(page);
  await page.goto('/tasks/new');
  await field(page, 'Título').fill('Agendar reunião');
  await page
    .getByRole('button', { name: 'Criar tarefa' })
    .filter({ visible: true })
    .click();
  await expect(noticeToast(page, CREATED)).toBeVisible();
  const [task] = await readTasks();
  return task.id;
}

test('CA-38: tells the task created in a toast at the bottom right, and takes the notice out of the URL', async ({
  page,
}) => {
  const id = await createThroughForm(page);

  const toast = noticeToast(page, CREATED);
  await expect(toast.getByRole('status')).toHaveText(CREATED);
  const box = await settledBox(toast);
  expect(1440 - (box.x + box.width)).toBeCloseTo(24, 0);
  expect(900 - (box.y + box.height)).toBeCloseTo(24, 0);
  await expect(page).toHaveURL(new RegExp(`/tasks/${id}$`));
  await expect(main(page).getByText(CREATED)).toHaveCount(0);
});

test('CA-39: the toast leaves by itself after 5 seconds', async ({ page }) => {
  await createThroughForm(page);
  // Away from the toast: the pointer over it stops the clock.
  await page.mouse.move(10, 10);

  // Past the 4 seconds of the Sonner, it is still there.
  await page.waitForTimeout(4_000);
  await expect(noticeToast(page, CREATED)).toBeVisible();
  await expect(noticeToast(page, CREATED)).toHaveCount(0, { timeout: 2_500 });
});

test('CA-40: a reload does not show the toast again', async ({ page }) => {
  await createThroughForm(page);
  await expect(page).not.toHaveURL(/notice=/);

  await page.reload();
  await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible();
  // The time the effect of a toast would take to run.
  await page.waitForTimeout(1_000);

  await expect(toasts(page)).toHaveCount(0);
  await expect(page.getByText(CREATED)).toHaveCount(0);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-41: the notice stays in the content of the page', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);

    await field(page, 'Nome').fill('Ana Souza');
    await main(page).getByRole('button', { name: 'Salvar' }).click();

    await expect(page).toHaveURL('/account?notice=profile-saved');
    await expect(main(page).getByRole('status')).toHaveText('Perfil salvo');
    await expect(toasts(page)).toHaveCount(0);
  });
});

test('CA-42: a notice that is not a success stays in the content of the page', async ({
  page,
}) => {
  const { id } = await createTask({ title: 'Agendar reunião' });
  await signIn(page);

  for (const [path, text] of [
    [
      `/tasks/${id}?notice=action-refused&problem=email_unverified`,
      'Confirme seu email para mudar as tarefas.',
    ],
    ['/tasks?notice=task-gone', 'A tarefa não existe mais.'],
  ]) {
    await page.goto(path);

    await expect(
      main(page).getByRole('alert').filter({ visible: true }),
    ).toHaveText(text);
    // The time the effect of a toast would take to run.
    await page.waitForTimeout(1_000);
    await expect(toasts(page)).toHaveCount(0);
    await expect(page).toHaveURL(/notice=/);
  }
});

test('shows the same notice each time, keeping the rest of the query', async ({
  page,
}) => {
  await signIn(page);
  await page.goto(`/organizations/${FAKE_ORGANIZATION.id}`);
  const name = field(page, 'Nome');
  const save = page
    .getByRole('button', { name: 'Salvar' })
    .filter({ visible: true });

  await name.fill('Acme Brasil');
  await save.click();
  await expect(noticeToast(page, 'Organização salva')).toHaveCount(1);
  await expect(page).not.toHaveURL(/notice=/);
  await name.fill('Acme Global');
  await save.click();
  await expect(noticeToast(page, 'Organização salva')).toHaveCount(2);

  await page.goto('/tasks?q=relat&notice=task-deleted&title=Agendar');
  await expect(noticeToast(page, 'Tarefa Agendar excluída')).toBeVisible();
  await expect(page).toHaveURL(/\/tasks\?q=relat$/);
});

test('shows the toast without motion when the system asks for less', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await createThroughForm(page);

  const style = await noticeToast(page, CREATED).evaluate((toast) => {
    const { transitionDuration, animationName } = getComputedStyle(toast);
    return { transitionDuration, animationName };
  });
  expect(style).toEqual({ transitionDuration: '0s', animationName: 'none' });
});

test('closes the toast over the element with the focus', async ({ page }) => {
  await createThroughForm(page);
  await settledBox(noticeToast(page, CREATED));

  await page.evaluate(() => {
    const button = document.createElement('button');
    button.textContent = 'Sob o toast';
    button.style.cssText = 'position:fixed;right:40px;bottom:40px;z-index:1';
    document.body.append(button);
    button.focus();
  });

  await expect(toasts(page)).toHaveCount(0);
});

for (const viewport of [
  { width: 390, height: 844 },
  { width: 700, height: 900 },
]) {
  test(`keeps the toast off "Nova tarefa" at ${viewport.width}px`, async ({
    page,
  }) => {
    await createTask({ title: 'Agendar reunião' });
    // On the computer: `signIn()` reads the sidebar, closed on the phone.
    await signIn(page);
    await page.setViewportSize(viewport);

    await page.goto(
      `/tasks?notice=task-deleted&title=${encodeURIComponent('Escrever o relatório')}`,
    );

    const toast = await settledBox(
      noticeToast(page, 'Tarefa Escrever o relatório excluída'),
    );
    expect(viewport.height - (toast.y + toast.height)).toBeCloseTo(80, 0);
    const link = page
      .getByRole('link', { name: 'Nova tarefa' })
      .filter({ visible: true })
      .first();
    const button = (await link.boundingBox())!;
    const crosses =
      toast.x < button.x + button.width &&
      button.x < toast.x + toast.width &&
      toast.y < button.y + button.height &&
      button.y < toast.y + toast.height;
    expect(crosses).toBe(false);
    if (
      (await link.evaluate((element) => getComputedStyle(element).position)) ===
      'fixed'
    ) {
      expect(button.y - (toast.y + toast.height)).toBeGreaterThanOrEqual(16);
    }
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`has no violation with the toast in sight, in the ${theme} theme`, async ({
    page,
  }) => {
    await storeTheme(page, theme);
    await createThroughForm(page);

    await expect(visibleText(page, CREATED)).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);
  });
}
