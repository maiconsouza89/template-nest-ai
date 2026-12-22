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
  jpegOf,
  main,
  menuDrawer,
  nameAccount,
  openCropDialog,
  openOtherSession,
  PHONE,
  phoneMenuButton,
  pngOf,
  resetAuth,
  setApiState,
  setLogo,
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

// The tests share the fake API, and the one worker runs them one after the
// other, each from a state of its own: not in `serial` mode, so a test
// that fails does not skip the ones after it. A step that does not find
// its control fails fast, with its name.
test.use({ actionTimeout: 10_000 });
// Each test opens many pages and states, one after the other: far more
// than the 30 seconds of a test by default, on a slower machine.
test.describe.configure({ timeout: 120_000 });

const ACME = FAKE_ORGANIZATION.id;
// The widest window of the phone, the last one below `md`, and the
// window of the phone of the frames.
const WINDOWS = [PHONE, { width: 767, height: 844 }];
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
 * opened: the rest is not to tap while it is open. A slider takes the
 * touch on its track, by the control around it, and on its thumb: both
 * are measured. Left out, as the rule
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
      const slider = control.closest('[data-slot=slider-control]');
      const thumb = control.closest<HTMLElement>('[data-slot=slider-thumb]');
      const height =
        slider && thumb
          ? Math.min(
              slider.getBoundingClientRect().height,
              touchOf(thumb).height,
            )
          : touchOf(control).height;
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

/** Opens the drawer of the menu on the page `path`. */
async function openDrawer(page: Page, path = '/') {
  await open(page, path);
  await clickUntilVisible(phoneMenuButton(page), menuDrawer(page));
}

for (const size of WINDOWS) {
  const at = `at ${size.width}`;

  test(`the menus of the shell, the palette and the shortcuts, ${at}`, async ({
    page,
  }) => {
    await nameAccount(ANA, 'Ana Souza');
    await createTask({ title: 'Agendar reunião' });
    await signInOnThePhone(page, ANA, size);

    await open(page, '/');
    await expectAllTall(page, `/, ${at}`);
    await expectOpenedTall(
      page,
      phoneMenuButton(page),
      menuDrawer(page),
      `the menu, with the card of the getting started, ${at}`,
    );
    await expect(menuDrawer(page).getByText('Primeiros passos')).toBeVisible();
    await expectOpenedTall(
      page,
      menuDrawer(page).getByRole('button', { name: /^Menu da conta/ }),
      menu(page),
      `the menu of the account, ${at}`,
    );
    await expectOpenedTall(
      page,
      menu(page).getByRole('menuitem', { name: 'Tema', exact: true }),
      page.getByRole('menuitemradio', { name: 'Sistema' }),
      `the submenu Tema, ${at}`,
    );
    await openDrawer(page);
    await expectOpenedTall(
      page,
      menuDrawer(page).getByRole('button', { name: /^Organização ativa/ }),
      menu(page),
      `the switch of the organization, ${at}`,
    );
    await openDrawer(page);
    const palette = page.getByRole('dialog', { name: 'Paleta de comandos' });
    await expectOpenedTall(
      page,
      menuDrawer(page).getByRole('button', { name: 'Buscar…' }),
      palette,
      `the palette, ${at}`,
    );
    await page.keyboard.type('a');
    await expect(page.getByRole('group', { name: 'Tarefas' })).toBeVisible();
    await expectAllTall(page, `the palette, with a search, ${at}`);
    await page.keyboard.type('zzzz');
    await expect(palette.getByRole('status')).toHaveText('Nenhum resultado.');
    await expectAllTall(page, `the palette, with nothing found, ${at}`);

    await open(page, '/');
    const shortcuts = page.getByRole('dialog', { name: 'Atalhos do teclado' });
    // The listener of the keys may hydrate after the page: until it does,
    // ? does nothing.
    await expect(async () => {
      await page.keyboard.press('?');
      await expect(shortcuts).toBeVisible({ timeout: 500 });
    }).toPass();
    await expectAllTall(page, `the list of the shortcuts, ${at}`);
  });

  test(`the pages of the tasks, ${at}`, async ({ page }) => {
    await addMember(ACME, BIA, 'member');
    const { id } = await createTask({
      title: 'Agendar reunião',
      assignee: BIA,
    });
    // A list longer than its first page, with "Carregar mais".
    for (let number = 1; number <= 20; number++) {
      await createTask({ title: `Tarefa ${number}` });
    }
    await signInOnThePhone(page, ANA, size);

    await open(page, '/tasks');
    await expect(
      main(page).getByRole('button', { name: 'Carregar mais' }),
    ).toBeVisible();
    await expectAllTall(page, `/tasks, with "Carregar mais", ${at}`);
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: /^Ordenação/ }),
      menu(page),
      `the order of /tasks, ${at}`,
    );
    await open(page, '/tasks?q=zzzz');
    await expectAllTall(page, `/tasks, a search with nothing, ${at}`);
    await open(page, '/tasks?status=done');
    await expectAllTall(page, `/tasks, a tab with nothing, ${at}`);
    await open(page, '/tasks?notice=task-created&title=Agendar');
    await expectAllTall(page, `/tasks, with a toast, ${at}`);

    await open(page, '/tasks/new');
    await expectAllTall(page, `/tasks/new, ${at}`);
    for (const field of ['Status', 'Responsável']) {
      await open(page, '/tasks/new');
      await expectOpenedTall(
        page,
        main(page).getByRole('combobox', { name: field }),
        page.getByRole('listbox'),
        `the Select ${field} of /tasks/new, ${at}`,
      );
    }
    await open(page, '/tasks/new');
    await expectOpenedTall(
      page,
      main(page).locator('[data-slot=popover-trigger]'),
      page.getByRole('dialog'),
      `the calendar of /tasks/new, ${at}`,
    );
    await open(page, '/tasks/new');
    await main(page).getByRole('button', { name: 'Criar tarefa' }).click();
    await expect(main(page).locator('[data-slot=alert]')).toBeVisible();
    await expectAllTall(page, `/tasks/new, with errors, ${at}`);

    await open(page, `/tasks/${id}`);
    await expectAllTall(page, `/tasks/<id>, ${at}`);
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: 'Excluir' }),
      page.getByRole('alertdialog'),
      `the deletion of a task, ${at}`,
    );
    await open(page, `/tasks/${id}?edit=1`);
    await expectAllTall(page, `/tasks/<id>?edit=1, ${at}`);
    await open(page, `/tasks/${MISSING}`);
    await expectAllTall(page, `a task not found, ${at}`);
  });

  test(`the pages of the organizations, ${at}`, async ({ page }) => {
    await addMember(ACME, BIA, 'member');
    await invite(CAIO);
    await signInOnThePhone(page, ANA, size);

    await open(page, '/organizations');
    await expectAllTall(page, `/organizations, ${at}`);
    await open(page, '/organizations/new');
    await expectAllTall(page, `/organizations/new, ${at}`);
    await open(page, `/organizations/${MISSING}`);
    await expectAllTall(page, `an organization not found, ${at}`);

    await open(page, `/organizations/${ACME}`);
    await expectAllTall(page, `the tab General, ${at}`);
    await openCropDialog(
      page,
      'Enviar logo',
      await pngOf(page, 800, 600),
      'Recortar o logo',
    );
    await expectAllTall(page, `the crop of the logo, ${at}`);
    await setLogo('Acme', imageUrl('acme'));
    await open(page, `/organizations/${ACME}`);
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: 'Alterar logo' }),
      menu(page),
      `the menu of the logo, ${at}`,
    );

    await open(page, `/organizations/${ACME}/members`);
    await expectAllTall(page, `the tab Members, ${at}`);
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: `Ações de ${BIA}` }),
      menu(page),
      `the menu of a member, ${at}`,
    );
    await expectOpenedTall(
      page,
      menu(page).getByRole('menuitem', { name: 'Mudar papel' }),
      page.getByRole('dialog'),
      `the change of a role, ${at}`,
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
      `the removal of a member, ${at}`,
    );
    await open(page, `/organizations/${ACME}/members`);
    const invitation = page.getByRole('dialog');
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: 'Convidar', exact: true }),
      invitation,
      `the invitation, ${at}`,
    );
    await expectOpenedTall(
      page,
      invitation.getByRole('combobox', { name: 'Papel' }),
      page.getByRole('listbox'),
      `the Select of the role of the invitation, ${at}`,
    );
    await open(page, `/organizations/${ACME}/members?q=zzzz`);
    await expectAllTall(page, `the tab Members, a search with nothing, ${at}`);
    await open(page, `/organizations/${ACME}/invitations`);
    await expectAllTall(page, `the tab Invitations, ${at}`);
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: new RegExp(CAIO) }),
      menu(page),
      `the menu of an invitation, ${at}`,
    );
    await expectOpenedTall(
      page,
      menu(page).getByRole('menuitem', { name: 'Cancelar convite' }),
      page.getByRole('alertdialog'),
      `the cancellation of an invitation, ${at}`,
    );
    for (const button of [
      'Sair da organização',
      'Transferir a propriedade',
      'Excluir a organização',
    ]) {
      await open(page, `/organizations/${ACME}/danger`);
      if (button === 'Sair da organização') {
        await expectAllTall(page, `the tab Danger zone, ${at}`);
      }
      await expectOpenedTall(
        page,
        main(page).getByRole('button', { name: button, exact: true }),
        page.getByRole('dialog'),
        `${button}, ${at}`,
      );
    }
  });

  test(`the pages of the account, ${at}`, async ({ page }) => {
    await nameAccount(ANA, 'Ana Souza');
    await openOtherSession(ANA, { browser: 'Firefox', os: 'Windows' });
    await signInOnThePhone(page, ANA, size);

    await open(page, '/account');
    await expectAllTall(page, `the tab Profile, ${at}`);
    await openCropDialog(
      page,
      'Enviar foto',
      await jpegOf(page, 800, 600),
      'Recortar a foto',
    );
    await expectAllTall(page, `the crop of the photo, ${at}`);
    await setPhoto(ANA, imageUrl('ana'));
    await open(page, '/account');
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: 'Alterar foto' }),
      menu(page),
      `the menu of the photo, ${at}`,
    );
    await open(page, '/account/security');
    await expectAllTall(page, `the tab Security, ${at}`);
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: 'Encerrar', exact: true }),
      page.getByRole('alertdialog'),
      `the end of a session, ${at}`,
    );
    await open(page, '/account/danger');
    await expectAllTall(page, `the tab Danger zone of the account, ${at}`);
  });

  test(`the pages of a member, its first use, and the deletion of the account, ${at}`, async ({
    page,
  }) => {
    await addMember(ACME, BIA, 'member');
    await signInOnThePhone(page, BIA, size);

    for (const path of [
      '/tasks',
      `/organizations/${ACME}`,
      `/organizations/${ACME}/members`,
    ]) {
      await open(page, path);
      await expectAllTall(page, `a member, ${path}, ${at}`);
    }
    await open(page, `/organizations/${ACME}/danger`);
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: 'Sair da organização' }),
      page.getByRole('alertdialog'),
      `a member, the leaving, ${at}`,
    );
    await open(page, '/account/danger');
    await expectOpenedTall(
      page,
      main(page).getByRole('button', { name: 'Excluir conta' }),
      page.getByRole('dialog'),
      `the deletion of the account, ${at}`,
    );
  });

  test(`the email not confirmed, ${at}`, async ({ page }) => {
    await unverifyEmail(ANA);
    const { id } = await createTask({ title: 'Agendar reunião' });
    await signInOnThePhone(page, ANA, size);

    for (const path of [
      '/',
      '/tasks',
      '/tasks/new',
      `/tasks/${id}`,
      '/organizations/new',
      '/account',
    ]) {
      await open(page, path);
      await expectAllTall(page, `the email not confirmed, ${path}, ${at}`);
    }
  });

  for (const state of ['database-down', 'offline'] as const) {
    test(`the API ${state}, ${at}`, async ({ page }) => {
      await createTask({ title: 'Agendar reunião' });
      await signInOnThePhone(page, ANA, size);

      await setApiState(state);
      for (const path of [
        '/',
        '/tasks',
        '/tasks/new',
        '/organizations',
        `/organizations/${ACME}`,
        '/account',
      ]) {
        await open(page, path);
        await expectAllTall(page, `the API ${state}, ${path}, ${at}`);
      }
    });
  }

  test(`the page of an address that does not exist, ${at}`, async ({
    page,
  }) => {
    await signInOnThePhone(page, ANA, size);

    await open(page, '/nao-existe');
    await expect(
      page.getByRole('heading', { name: 'Página não encontrada' }),
    ).toBeVisible();
    await expectAllTall(page, `a page not found, ${at}`);
  });

  test(`an account with no organization, ${at}`, async ({ page }) => {
    await signUpWithoutOrganization(page);
    await page.setViewportSize(size);

    for (const path of ['/', '/tasks', '/tasks/new', '/organizations']) {
      await open(page, path);
      await expectAllTall(page, `no organization, ${path}, ${at}`);
    }
    await openDrawer(page);
    await expectOpenedTall(
      page,
      menuDrawer(page).getByRole('button', { name: 'Buscar…' }),
      page.getByRole('dialog', { name: 'Paleta de comandos' }),
      `no organization, the palette, ${at}`,
    );
  });
}
