import { expect, type Page, test } from '@playwright/test';
import {
  createTask,
  main,
  openDeleteDialog,
  openDueCalendar,
  resetAuth,
  setApiState,
  signIn,
  storeTheme,
  violationsOf,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

const heading = (page: Page) => main(page).getByRole('heading', { level: 1 });

for (const theme of ['light', 'dark'] as const) {
  test(`CA-26: the pages of the tasks have no violation, in the ${theme} theme`, async ({
    page,
  }) => {
    await storeTheme(page, theme);
    const { id } = await createTask({
      title: 'Escrever o relatório',
      status: 'doing',
      description: 'Até sexta',
      dueAt: '2027-12-24T12:00:00.000Z',
    });
    await createTask({ title: 'Revisar contrato' });
    // The calendar opens on the month of the browser: December 2027.
    await page.clock.setFixedTime(new Date('2027-12-20T12:00:00-03:00'));
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);

    // The list, on the computer and on the phone.
    await page.goto('/tasks');
    await expect(
      main(page).getByRole('link', { name: 'Escrever o relatório' }),
    ).toBeVisible();
    expect(await violationsOf(page)).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(heading(page)).toHaveText('Tarefas da Acme');
    expect(await violationsOf(page)).toEqual([]);
    await page.setViewportSize({ width: 1440, height: 900 });

    // The creation, with the calendar of the due date open.
    await page.goto('/tasks/new');
    await expect(heading(page)).toHaveText('Nova tarefa');
    await openDueCalendar(page);
    expect(await violationsOf(page)).toEqual([]);

    // The task, with the dialog of the deletion open.
    await page.goto(`/tasks/${id}`);
    await expect(heading(page)).toHaveText('Escrever o relatório');
    await openDeleteDialog(page, 'Escrever o relatório');
    expect(await violationsOf(page)).toEqual([]);
  });

  test(`the primary button under the pointer keeps the contrast, in the ${theme} theme`, async ({
    page,
  }) => {
    await storeTheme(page, theme);
    await createTask({ title: 'Escrever o relatório' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await signIn(page);
    await page.goto('/tasks');
    const newTask = main(page).getByRole('link', { name: 'Nova tarefa' });
    const background = () =>
      newTask.evaluate((link) => getComputedStyle(link).backgroundColor);
    const atRest = await background();

    await newTask.hover();

    // The color of the hover, and not the one at rest, is what axe reads.
    await expect.poll(background).not.toBe(atRest);
    expect(await violationsOf(page)).toEqual([]);
  });
}
