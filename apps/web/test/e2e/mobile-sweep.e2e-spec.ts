import { expect, type Locator, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  ANA,
  animationsEnd,
  BIA,
  clickUntilVisible,
  createTask,
  imageUrl,
  invite,
  main,
  nameAccount,
  openOtherSession,
  resetAuth,
  menuDrawer,
  PHONE,
  phoneMenuButton,
  setApiState,
  setPhoto,
  signInOnThePhone,
  signUpWithoutOrganization,
  unverifyEmail,
} from './support';

// The sweep of the phone: every control in sight on every page of the shell
// and in its states, at least 44px tall, or reached by a touch 44px tall
// around it (`spec.md`, Celular). A control below that fails the test with
// its page, its tag and its name. What the rule does not cover is left out,
// each with why, in `smallTargets()`.

// The tests share the fake API, so they run one after the other.
test.describe.configure({ mode: 'serial' });
// A step that does not find its control fails fast, with its name.
test.use({ actionTimeout: 10_000 });

const ACME = FAKE_ORGANIZATION.id;
const CAIO = 'caio@example.com';
const MISSING = '0198c0de-0000-7000-8000-0000000000ff';

test.beforeEach(async () => {
  await setApiState('ok');
  await resetAuth();
});

test.afterAll(() => setApiState('ok'));

/**
 * The controls in sight whose touch is below 44px tall, as
 * `<tag> "<name>" (<height>px)`. The touch is the box of the control or,
 * when its `::after` is placed over it, the box of the `::after` too: a
 * link that covers its item, or a small button with a wider touch around
 * it. With a menu, a list or a dialog open, only what is in the last one
 * opened: the rest is not to tap while it is open. Left out, as the rule
 * of the phone does not cover them:
 * - a link inside a paragraph or a sentence: WCAG 2.5.8 leaves a target
 *   in a line of text out;
 * - text that only shows a tooltip, focusable for the keyboard to reach
 *   it: it does nothing on a tap;
 * - the input of a field group of 44px, as the search: the group is the
 *   field, and a tap on it reaches the input;
 * - what is hidden from everyone: `inert`, `aria-hidden` or not in sight.
 */
async function smallTargets(page: Page) {
  await animationsEnd(page);
  return page.evaluate(() => {
    const CONTROLS =
      'a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=link], [role=tab], [role^=menuitem], [role=option], [role=checkbox], [role=switch], [role=combobox], [tabindex]:not([tabindex="-1"])';
    const POPUPS =
      '[role=dialog], [role=alertdialog], [role=menu], [role=listbox]';

    /** The box of the touch of `control`, with its `::after` when placed. */
    function touchOf(control: HTMLElement) {
      const box = control.getBoundingClientRect();
      const after = getComputedStyle(control, '::after');
      if (after.content === 'none' || after.position !== 'absolute') {
        return box;
      }
      const holder =
        getComputedStyle(control).position === 'static'
          ? (control.offsetParent as HTMLElement | null)
          : control;
      if (!holder) return box;
      // The `::after` is placed from the padding box of its holder; with
      // no width, as with only its top and bottom set, it takes no touch.
      const px = (value: string) => Number.parseFloat(value) || 0;
      if (holder.clientWidth - px(after.left) - px(after.right) < 1) {
        return box;
      }
      const top = holder.getBoundingClientRect().top + holder.clientTop;
      return {
        height:
          Math.max(box.bottom, top + holder.clientHeight - px(after.bottom)) -
          Math.min(box.top, top + px(after.top)),
      };
    }

    const popups = [...document.querySelectorAll<HTMLElement>(POPUPS)].filter(
      (popup) => popup.checkVisibility(),
    );
    const scope = popups.at(-1) ?? document.body;
    const small: string[] = [];
    for (const control of scope.querySelectorAll<HTMLElement>(CONTROLS)) {
      if (control.closest('[inert], [aria-hidden="true"]')) continue;
      if (!control.checkVisibility({ visibilityProperty: true })) continue;
      const box = control.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue;
      const height = touchOf(control).height;
      if (height >= 43.5) continue;

      const text = control.textContent?.trim() ?? '';
      const paragraph = control.closest('p');
      const inText =
        (!!paragraph && paragraph.textContent?.trim() !== text) ||
        [...(control.parentElement?.childNodes ?? [])].some(
          (node) =>
            node.nodeType === Node.TEXT_NODE && !!node.textContent?.trim(),
        );
      if (control.tagName === 'A' && inText) continue;
      if (
        control.dataset.slot === 'tooltip-trigger' &&
        !['A', 'BUTTON'].includes(control.tagName)
      ) {
        continue;
      }
      const group = control.closest('[data-slot=input-group]');
      if (
        group &&
        control.dataset.slot === 'input-group-control' &&
        group.getBoundingClientRect().height >= 44
      ) {
        continue;
      }

      const name = (control.getAttribute('aria-label') || text)
        .replace(/\s+/g, ' ')
        .slice(0, 40);
      small.push(
        `${control.tagName.toLowerCase()} "${name}" (${Math.round(height)}px)`,
      );
    }
    return small;
  });
}

/** Expects no control below 44px in the state `state` of the page. */
async function expectAllTall(page: Page, state: string) {
  expect.soft(await smallTargets(page), state).toEqual([]);
}

/** Opens `path` and waits for its content. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
}

/** Opens what `trigger` opens, `opened`, and expects all of it tall. */
async function expectOpenedTall(
  page: Page,
  trigger: Locator,
  opened: Locator,
  state: string,
) {
  await clickUntilVisible(trigger, opened);
  await expectAllTall(page, state);
}

const menu = (page: Page) => page.getByRole('menu').last();

test('the pages of the shell and their menus and dialogs, for an owner', async ({
  page,
}) => {
  test.setTimeout(180_000);
  await nameAccount(ANA, 'Ana Souza');
  await addMember(ACME, BIA, 'member');
  await invite(CAIO);
  await openOtherSession(ANA, { browser: 'Firefox', os: 'Windows' });
  const { id } = await createTask({ title: 'Agendar reunião', assignee: BIA });
  await signInOnThePhone(page);

  await open(page, '/');
  await expectAllTall(page, '/');
  await expectOpenedTall(
    page,
    phoneMenuButton(page),
    menuDrawer(page),
    'the menu',
  );
  await expectOpenedTall(
    page,
    menuDrawer(page).getByRole('button', { name: /^Menu da conta/ }),
    menu(page),
    'the menu of the account',
  );
  await expectOpenedTall(
    page,
    menu(page).getByRole('menuitem', { name: 'Tema', exact: true }),
    page.getByRole('menuitemradio', { name: 'Sistema' }),
    'the submenu Tema',
  );
  await open(page, '/');
  await clickUntilVisible(phoneMenuButton(page), menuDrawer(page));
  await expectOpenedTall(
    page,
    menuDrawer(page).getByRole('button', { name: /^Organização ativa/ }),
    menu(page),
    'the switch of the organization',
  );
  await open(page, '/');
  await clickUntilVisible(phoneMenuButton(page), menuDrawer(page));
  await expectOpenedTall(
    page,
    menuDrawer(page).getByRole('button', { name: 'Buscar…' }),
    page.getByRole('dialog', { name: 'Paleta de comandos' }),
    'the palette',
  );
  await page.keyboard.type('a');
  await expect(page.getByRole('group', { name: 'Tarefas' })).toBeVisible();
  await expectAllTall(page, 'the palette, with a search');

  await open(page, '/tasks');
  await expectAllTall(page, '/tasks');
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: /^Ordenação/ }),
    menu(page),
    'the order of /tasks',
  );
  await open(page, '/tasks?q=zzzz');
  await expectAllTall(page, '/tasks, a search with nothing');
  await open(page, '/tasks?status=done');
  await expectAllTall(page, '/tasks, a tab with nothing');
  await open(page, '/tasks?notice=task-created&title=Agendar');
  await expectAllTall(page, '/tasks, with a toast');

  await open(page, '/tasks/new');
  await expectAllTall(page, '/tasks/new');
  await expectOpenedTall(
    page,
    main(page).getByRole('combobox', { name: 'Status' }),
    page.getByRole('listbox'),
    'the Select of /tasks/new',
  );
  await open(page, '/tasks/new');
  await expectOpenedTall(
    page,
    main(page).locator('[data-slot=popover-trigger]'),
    page.getByRole('dialog'),
    'the calendar of /tasks/new',
  );
  await open(page, '/tasks/new');
  await main(page).getByRole('button', { name: 'Criar tarefa' }).click();
  await expect(main(page).locator('[data-slot=alert]')).toBeVisible();
  await expectAllTall(page, '/tasks/new, with errors');

  await open(page, `/tasks/${id}`);
  await expectAllTall(page, '/tasks/<id>');
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: 'Excluir' }),
    page.getByRole('alertdialog'),
    'the deletion of a task',
  );
  await open(page, `/tasks/${id}?edit=1`);
  await expectAllTall(page, '/tasks/<id>?edit=1');
  await open(page, `/tasks/${MISSING}`);
  await expectAllTall(page, 'a task not found');

  await open(page, '/organizations');
  await expectAllTall(page, '/organizations');
  await open(page, '/organizations/new');
  await expectAllTall(page, '/organizations/new');
  await open(page, `/organizations/${MISSING}`);
  await expectAllTall(page, 'an organization not found');

  await open(page, `/organizations/${ACME}`);
  await expectAllTall(page, 'the tab General');
  await open(page, `/organizations/${ACME}/members`);
  await expectAllTall(page, 'the tab Members');
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: `Ações de ${BIA}` }),
    menu(page),
    'the menu of a member',
  );
  await expectOpenedTall(
    page,
    menu(page).getByRole('menuitem', { name: 'Mudar papel' }),
    page.getByRole('dialog'),
    'the change of a role',
  );
  await open(page, `/organizations/${ACME}/members`);
  await clickUntilVisible(
    main(page).getByRole('button', { name: `Ações de ${BIA}` }),
    menu(page),
  );
  await expectOpenedTall(
    page,
    menu(page).getByRole('menuitem', { name: 'Remover da organização' }),
    page.getByRole('alertdialog'),
    'the removal of a member',
  );
  await open(page, `/organizations/${ACME}/members`);
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: 'Convidar', exact: true }),
    page.getByRole('dialog'),
    'the invitation',
  );
  await open(page, `/organizations/${ACME}/members?q=zzzz`);
  await expectAllTall(page, 'the tab Members, a search with nothing');
  await open(page, `/organizations/${ACME}/invitations`);
  await expectAllTall(page, 'the tab Invitations');
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: new RegExp(CAIO) }),
    menu(page),
    'the menu of an invitation',
  );
  await expectOpenedTall(
    page,
    menu(page).getByRole('menuitem', { name: 'Cancelar convite' }),
    page.getByRole('alertdialog'),
    'the cancellation of an invitation',
  );
  for (const button of [
    'Sair da organização',
    'Transferir a propriedade',
    'Excluir a organização',
  ]) {
    await open(page, `/organizations/${ACME}/danger`);
    if (button === 'Sair da organização') {
      await expectAllTall(page, 'the tab Danger zone');
    }
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: button, exact: true }),
      page.getByRole('dialog'),
      button,
    );
  }

  await open(page, '/account');
  await expectAllTall(page, 'the tab Profile');
  await setPhoto(ANA, imageUrl('ana'));
  await open(page, '/account');
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: 'Alterar foto' }),
    menu(page),
    'the menu of the photo',
  );
  await open(page, '/account/security');
  await expectAllTall(page, 'the tab Security');
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: 'Encerrar', exact: true }),
    page.getByRole('alertdialog'),
    'the end of a session',
  );
  await open(page, '/account/danger');
  await expectAllTall(page, 'the tab Danger zone of the account');
});

test('the pages of a member, and the deletion of the account', async ({
  page,
}) => {
  await addMember(ACME, BIA, 'member');
  await createTask({ title: 'Agendar reunião' });
  await signInOnThePhone(page, BIA);

  for (const path of [
    '/tasks',
    `/organizations/${ACME}`,
    `/organizations/${ACME}/members`,
  ]) {
    await open(page, path);
    await expectAllTall(page, `a member, ${path}`);
  }
  await open(page, `/organizations/${ACME}/danger`);
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: 'Sair da organização' }),
    page.getByRole('alertdialog'),
    'a member, the leaving',
  );
  await open(page, '/account/danger');
  await expectOpenedTall(
    page,
    main(page).getByRole('button', { name: 'Excluir conta' }),
    page.getByRole('dialog'),
    'the deletion of the account',
  );
});

test('the email not confirmed, and the API down', async ({ page }) => {
  await unverifyEmail(ANA);
  await createTask({ title: 'Agendar reunião' });
  await signInOnThePhone(page);

  for (const path of ['/', '/tasks', '/tasks/new', '/account']) {
    await open(page, path);
    await expectAllTall(page, `the email not confirmed, ${path}`);
  }

  await setApiState('database-down');
  for (const path of ['/tasks', '/organizations', `/organizations/${ACME}`]) {
    await open(page, path);
    await expectAllTall(page, `the API down, ${path}`);
  }
});

test('the menu with the card of the getting started', async ({ page }) => {
  await signInOnThePhone(page);

  await open(page, '/');
  await expectOpenedTall(
    page,
    phoneMenuButton(page),
    menuDrawer(page),
    'the menu, with the card of the getting started',
  );
  await expect(menuDrawer(page).getByText('Primeiros passos')).toBeVisible();
});

test('an account with no organization', async ({ page }) => {
  await signUpWithoutOrganization(page);
  await page.setViewportSize(PHONE);

  for (const path of ['/', '/tasks', '/tasks/new', '/organizations']) {
    await open(page, path);
    await expectAllTall(page, `no organization, ${path}`);
  }
});
