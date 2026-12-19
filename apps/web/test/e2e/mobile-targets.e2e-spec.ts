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
  main,
  nameAccount,
  openAvatarMenu,
  openOtherSession,
  openTasks,
  resetAuth,
  setApiState,
  setPhoto,
  signIn,
} from './support';

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });

const PHONE = { width: 390, height: 844 };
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

// The bar of the phone, the only banner: each page has its own bar on the
// computer.
const menuButton = (page: Page) =>
  page.getByRole('banner').getByRole('button', { name: 'Abrir menu' });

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

/** Signs ana in, and makes the window the one of a phone. */
async function signInOnThePhone(page: Page) {
  await signIn(page);
  // After the login: on a phone, the sidebar it checks is closed.
  await page.setViewportSize(PHONE);
}

test('CA-23: the controls of the tasks and of the tab Members are at least 44px tall on a phone', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await createTask({ title: 'Agendar reunião' });
  await createTask({ title: 'Preparar relatório', status: 'doing' });
  await signInOnThePhone(page);

  await openTasks(page);
  await expectTall(menuButton(page), 'the button of the menu');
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
  await expectTall(menuButton(page), 'the button of the menu');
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
