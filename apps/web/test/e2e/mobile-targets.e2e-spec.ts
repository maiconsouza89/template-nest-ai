import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  animationsEnd,
  avatarButton,
  BIA,
  boxOf,
  createTask,
  imageUrl,
  invitationMenuButton,
  invite,
  jpegOf,
  main,
  nameAccount,
  openAvatarMenu,
  openCropDialog,
  openOtherSession,
  openTasks,
  phoneMenuButton,
  resetAuth,
  setApiState,
  setPhoto,
  signInOnThePhone,
  unverifyEmail,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const ACME = FAKE_ORGANIZATION.id;
const CAIO = 'caio@example.com';

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
  await nameAccount(ANA, 'Ana Souza');
});

test.afterAll(() => setApiState('ok'));

/** The box of the search field of `name`: the group around the input. */
const searchField = (page: Page, name: string) =>
  main(page)
    .locator('[data-slot="input-group"]')
    .filter({ has: page.getByRole('searchbox', { name }) });

/** Expects each of `locator` in sight at least 44px tall, and one at least. */
async function expectTall(locator: Locator, what: string) {
  const visible = locator.filter({ visible: true });
  const count = await visible.count();
  expect(count, what).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const { height } = await boxOf(visible.nth(i));
    expect(height, `${what} ${i + 1}`).toBeGreaterThanOrEqual(44);
  }
}

test('CA-23: the controls of the tasks and of the tab Members are at least 44px tall on a phone', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await createTask({ title: 'Agendar reunião' });
  await createTask({ title: 'Preparar relatório', status: 'doing' });
  await signInOnThePhone(page);

  await openTasks(page);
  await expectTall(phoneMenuButton(page), 'the button of the menu');
  await expectTall(
    main(page)
      .getByRole('navigation', { name: 'Status das tarefas' })
      .getByRole('link'),
    'the chip',
  );
  await expectTall(searchField(page, 'Buscar tarefas'), 'the search');
  await expectTall(
    main(page).getByRole('button', { name: 'Buscar', exact: true }),
    'Buscar',
  );
  await expectTall(
    main(page).getByRole('button', { name: /^Ordenação: / }),
    'the order',
  );
  await expectTall(
    main(page).getByRole('link', { name: 'Nova tarefa' }),
    'Nova tarefa',
  );
  await expectTall(main(page).getByRole('listitem'), 'the item of a task');

  await page.goto(`/organizations/${ACME}/members`);
  await expectTall(phoneMenuButton(page), 'the button of the menu');
  await expectTall(
    main(page)
      .getByRole('navigation', { name: 'Seções da organização' })
      .getByRole('link'),
    'the tab',
  );
  await expectTall(searchField(page, 'Buscar membros'), 'the search');
  await expectTall(
    main(page).getByRole('button', { name: 'Buscar', exact: true }),
    'Buscar',
  );
  await expectTall(
    main(page).getByRole('button', { name: 'Convidar', exact: true }),
    'Convidar',
  );
  await expectTall(
    main(page).getByRole('button', { name: /^Ações de / }),
    'the menu ⋯',
  );
  await expectTall(main(page).getByRole('listitem'), 'the item of a member');
});

test('CA-23: each field and each button of the forms of a task and of a new organization is at least 44px tall on a phone', async ({
  page,
}) => {
  const { id } = await createTask({ title: 'Agendar reunião' });
  await signInOnThePhone(page);
  // The box of each control: the input, the button of a Select or of a
  // date, and the buttons and links of the form.
  const controls = (page: Page) =>
    main(page)
      .locator('form')
      .locator(
        '[data-slot="input"], [data-slot="select-trigger"], [data-slot="popover-trigger"], button, a',
      );

  for (const [path, count] of [
    // Título, Status, Responsável, Prazo, Hora and Criar tarefa.
    ['/tasks/new', 6],
    // The same, Salvar and Cancelar.
    [`/tasks/${id}?edit=1`, 7],
    // Nome, Criar and Cancelar.
    ['/organizations/new', 3],
  ] as const) {
    await page.goto(path);
    await expect(main(page).locator('form')).toBeVisible();

    await expect(controls(page).filter({ visible: true })).toHaveCount(count);
    await expectTall(controls(page), path);
  }

  // On the computer, the heights of before.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/tasks/new');
  const title = main(page).getByRole('textbox', { name: 'Título' });
  expect((await boxOf(title)).height).toBe(32);
});

test('the fields and the buttons of a dialog and of an alert dialog are 44px tall on a phone, and the close button takes a touch 44px wide', async ({
  page,
}) => {
  await signInOnThePhone(page);
  await page.goto(`/organizations/${ACME}/members`);
  await main(page)
    .getByRole('button', { name: 'Convidar', exact: true })
    .click();
  const dialog = page.getByRole('dialog', { name: /^Convidar/ });
  await expect(dialog).toBeVisible();
  await animationsEnd(page);

  await expectTall(
    dialog.locator('[data-slot="input"], [data-slot="select-trigger"]'),
    'the field',
  );
  await expectTall(
    dialog.locator('[data-slot="dialog-footer"]').getByRole('button'),
    'the button',
  );
  const close = dialog
    .getByRole('button', { name: 'Fechar' })
    .filter({ hasNot: page.locator('[data-slot="dialog-footer"] *') })
    .last();
  const box = await boxOf(close);
  // 20px from the center: out of the 28px of the button, inside its 44px.
  const hit = await page.evaluate(
    ([x, y]) =>
      document.elementFromPoint(x, y)?.closest('[data-slot="dialog-close"]')
        ?.textContent,
    [box.x + box.width / 2 + 20, box.y + box.height / 2 + 20] as const,
  );
  expect(hit).toBe('Fechar');

  // And the buttons of an alert dialog: the deletion of a task.
  const { id } = await createTask({ title: 'Agendar reunião' });
  await page.goto(`/tasks/${id}`);
  await main(page).getByRole('button', { name: 'Excluir' }).click();
  const alert = page.getByRole('alertdialog');
  await expect(alert).toBeVisible();
  await animationsEnd(page);
  await expectTall(
    alert.locator('[data-slot="alert-dialog-footer"]').getByRole('button'),
    'the button of the alert',
  );
});

test('"Reenviar" of the notice of an email not confirmed is 44px tall on a phone', async ({
  page,
}) => {
  await unverifyEmail(ANA);
  await signInOnThePhone(page);
  await page.goto('/account');

  await expectTall(
    main(page).getByRole('button', { name: 'Reenviar' }),
    'Reenviar',
  );
});

test('the list of the organizations on a phone: "Criar organização" of 44px, and the whole item opens its organization', async ({
  page,
}) => {
  await signInOnThePhone(page);
  await page.goto('/organizations');

  await expectTall(
    main(page).getByRole('link', { name: 'Criar organização' }),
    'Criar organização',
  );
  const item = main(page)
    .getByRole('listitem')
    .filter({ has: page.getByRole('link', { name: 'Acme' }) });
  // Still one link in the item: the name.
  await expect(item.getByRole('link')).toHaveCount(1);
  await expectTall(item, 'the item');
  // The line of the role and the members, away from the name.
  const box = await boxOf(item.getByText(/membros?$/));
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);

  await expect(page).toHaveURL(`/organizations/${ACME}`);
});

test('"Ver suas organizações" of an organization not found is 44px tall on a phone', async ({
  page,
}) => {
  await signInOnThePhone(page);
  await page.goto('/organizations/0198c0de-0000-7000-8000-0000000000ff');

  await expectTall(
    main(page).getByRole('link', { name: 'Ver suas organizações' }),
    'Ver suas organizações',
  );
});

test('the zoom of the crop takes a touch of 44px on a phone, on the thumb and on the track, and still moves by the keyboard and the drag', async ({
  page,
}) => {
  await signInOnThePhone(page);
  await page.goto('/account');
  const dialog = await openCropDialog(
    page,
    'Enviar foto',
    await jpegOf(page, 800, 600),
    'Recortar a foto',
  );
  const zoom = dialog.getByRole('slider', { name: 'Zoom' });
  const value = async () => Number(await zoom.getAttribute('aria-valuenow'));
  const track = dialog.locator('[data-slot="slider-track"]');
  const thumb = dialog.locator('[data-slot="slider-thumb"]');
  // The drawing does not change: a line of 4px and a thumb of 12px.
  expect((await boxOf(track)).height).toBe(4);
  expect((await boxOf(thumb)).height).toBe(12);
  expect(
    (await boxOf(dialog.locator('[data-slot="slider-control"]'))).height,
  ).toBeGreaterThanOrEqual(44);

  // A tap 18px below the line, at three quarters of it, moves the thumb.
  const line = await boxOf(track);
  const start = await value();
  await page.mouse.click(
    line.x + line.width * 0.75,
    line.y + line.height / 2 + 18,
  );
  await expect.poll(value).toBeGreaterThan(start);

  // A drag from 18px above the thumb, back to the start of the line.
  const knob = await boxOf(thumb);
  const moved = await value();
  await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2 - 18);
  await page.mouse.down();
  await page.mouse.move(line.x, line.y - 18, { steps: 5 });
  await page.mouse.up();
  await expect.poll(value).toBeLessThan(moved);

  // The keys still move it.
  const dragged = await value();
  await zoom.focus();
  await page.keyboard.press('End');
  await expect.poll(value).toBeGreaterThan(dragged);
});

test('the tab Invitations has "⋯" and "Convidar" of 44px on a phone', async ({
  page,
}) => {
  await invite(CAIO);
  await signInOnThePhone(page);
  await page.goto(`/organizations/${ACME}/invitations`);

  await expectTall(
    main(page).getByRole('button', { name: 'Convidar', exact: true }),
    'Convidar',
  );
  await expectTall(invitationMenuButton(page, CAIO), 'the menu ⋯');
});

test('the fields and the buttons of the cards of the tab Security are 44px tall on a phone', async ({
  page,
}) => {
  await openOtherSession(ANA, { browser: 'Firefox', os: 'Windows' });
  await signInOnThePhone(page);
  await page.goto('/account/security');

  const cards = main(page).locator('[data-slot="settings-card"]');
  await expectTall(
    // The box of each field: the input, or the group around one.
    cards.locator('[data-slot="input"], [data-slot="input-group"]'),
    'the field',
  );
  await expectTall(
    cards.getByRole('button', { name: /^Alterar senha$|^Encerrar/ }),
    'the button',
  );
});

test('the button of the avatar takes a touch 44px wide, and each item of its menu is 44px tall, on a phone', async ({
  page,
}) => {
  await setPhoto(ANA, imageUrl('ana'));
  await signInOnThePhone(page);
  await page.goto('/account');

  const button = avatarButton(page, 'Alterar foto');
  await expect(button).toBeVisible();
  const box = await boxOf(button);
  expect(Math.round(box.width)).toBe(32);
  // 20px from the center: out of the button, inside its 44px.
  const hit = await page.evaluate(
    ([x, y]) => {
      const element = document.elementFromPoint(x, y);
      return element?.closest('button')?.getAttribute('aria-label');
    },
    [box.x + box.width / 2 + 20, box.y + box.height / 2 + 20] as const,
  );
  expect(hit).toBe('Alterar foto');

  const menu = await openAvatarMenu(page, 'Alterar foto');
  // The menu grows in: its size, once it ends.
  await animationsEnd(page);
  await expectTall(menu.getByRole('menuitem'), 'the item of the menu');
});
