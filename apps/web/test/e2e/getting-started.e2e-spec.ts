import { expect, type Page, test } from '@playwright/test';
import { FAKE_ORGANIZATION } from '../fake-api';
import {
  addMember,
  BIA,
  CARLA,
  createOrganization,
  createTask,
  emailsTo,
  failNextInvitation,
  field,
  fieldError,
  formAlert,
  invitationsOf,
  invite,
  main,
  noticeToast,
  readOrganization,
  readTasks,
  requestsTo,
  resetAuth,
  setApiState,
  signIn,
  signInWithoutJavaScript,
  signUp,
  signUpWithoutOrganization,
  verificationLink,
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

// The window of the frames `getting-started / … / 1440`.
test.use({ viewport: { width: 1440, height: 900 } });

const ORGANIZATION_STEP = '/getting-started?step=organization';
const INVITATIONS_STEP = '/getting-started?step=invitations';
const TASK_STEP = '/getting-started?step=task';
const INVITATIONS_ROUTE = `/api/v1/organizations/${FAKE_ORGANIZATION.id}/invitations`;

const trail = (page: Page) =>
  page.getByRole('list', { name: 'Etapas dos primeiros passos' });
const trailItem = (page: Page, name: string) =>
  trail(page).getByRole('listitem').filter({ hasText: name });
const heading = (page: Page) => main(page).getByRole('heading', { level: 1 });
const nameField = (page: Page) => field(page, 'Nome da organização');
const emailsField = (page: Page) => field(page, 'Emails');
const titleField = (page: Page) => field(page, 'Título');
const button = (page: Page, name: string) =>
  main(page).getByRole('button', { name, exact: true });
const link = (page: Page, name: string) =>
  main(page).getByRole('link', { name, exact: true });

/** The step `name` is the current one of the trail. */
async function expectCurrent(page: Page, name: string) {
  await expect(trailItem(page, name)).toHaveAttribute('aria-current', 'step');
  await expect(heading(page)).toHaveText(name);
}

/** The step `name` of the trail is marked as done. */
async function expectDone(page: Page, name: string) {
  await expect(trailItem(page, name)).not.toHaveAttribute('aria-current');
  await expect(trailItem(page, name)).toContainText(`${name}, feita`);
}

/**
 * Signs ana, owner of Acme, in and opens the step `path`, in the window of
 * the frames `/ 390` when `narrow`: after the sign-in, which waits on the
 * sidebar of a computer.
 */
async function openStep(page: Page, path: string, { narrow = false } = {}) {
  await signIn(page);
  if (narrow) await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
}

const elevenEmails = Array.from(
  { length: 11 },
  (_, index) => `pessoa${index + 1}@acme.com.br`,
).join(', ');

test('CA-55: confirming the email goes to the step Organização of the getting started', async ({
  page,
}) => {
  await signUp(page);
  await page.goto(await verificationLink());

  await page.getByRole('button', { name: 'Confirmar email' }).click();

  await expect(page).toHaveURL(ORGANIZATION_STEP);
  await expect(nameField(page)).toHaveValue('Minha organização');
  await expectCurrent(page, 'Organização');
  await expectDone(page, 'Email confirmado');
});

test('CA-56: confirming the email of a member goes to the account, as before', async ({
  page,
}) => {
  await signUpWithoutOrganization(page);
  await addMember(FAKE_ORGANIZATION.id, CARLA, 'member');
  await page.goto(await verificationLink());

  await page.getByRole('button', { name: 'Confirmar email' }).click();

  // The toast takes the notice out of the URL once it shows.
  await expect(page).toHaveURL('/account');
  await expect(visibleText(page, 'Email confirmado')).toBeVisible();
  await expect(trail(page)).toHaveCount(0);
});

test('CA-57: the step Organização renames it and goes to the step Convites', async ({
  page,
}) => {
  await openStep(page, ORGANIZATION_STEP);
  await expect(nameField(page)).toHaveValue('Acme');

  await nameField(page).fill('Acme Ltda');
  await button(page, 'Continuar').click();

  await expect(page).toHaveURL(INVITATIONS_STEP);
  await expectCurrent(page, 'Convites');
  await expectDone(page, 'Organização');
  expect((await readOrganization(FAKE_ORGANIZATION.id)).name).toBe('Acme Ltda');
});

test('CA-58: the step Organização with the name empty tells it under the field', async ({
  page,
}) => {
  await openStep(page, ORGANIZATION_STEP);

  await nameField(page).fill('');
  await button(page, 'Continuar').click();

  await expect(fieldError(page, 'Nome da organização')).toHaveText(
    'Informe o nome da organização',
  );
  await expect(page).toHaveURL(ORGANIZATION_STEP);
  expect((await readOrganization(FAKE_ORGANIZATION.id)).name).toBe('Acme');
});

test('CA-59: the step Convites invites two emails as members and goes to the step Primeira tarefa', async ({
  page,
}) => {
  await openStep(page, INVITATIONS_STEP);

  await emailsField(page).fill('bruno@acme.com.br, carla@acme.com.br');
  await button(page, 'Enviar convites').click();

  await expect(page).toHaveURL(TASK_STEP);
  await expectCurrent(page, 'Primeira tarefa');
  const invitations = await invitationsOf(FAKE_ORGANIZATION.id);
  expect(
    invitations
      .map(({ email, role }) => ({ email, role }))
      .toSorted((a, b) => a.email.localeCompare(b.email)),
  ).toEqual([
    { email: 'bruno@acme.com.br', role: 'member' },
    { email: 'carla@acme.com.br', role: 'member' },
  ]);
});

test('CA-60: the step Convites with an invalid email tells it, and invites no one', async ({
  page,
}) => {
  await openStep(page, INVITATIONS_STEP);

  await emailsField(page).fill('bruno@acme.com.br, carla@');
  await button(page, 'Enviar convites').click();

  await expect(fieldError(page, 'Emails')).toHaveText(
    'Confira os emails: carla@',
  );
  await expect(formAlert(page)).toContainText(
    'Corrija o campo para enviar os convites',
  );
  await expect(formAlert(page)).toContainText('Confira os emails: carla@');
  await expect(page).toHaveURL(INVITATIONS_STEP);
  expect(await invitationsOf(FAKE_ORGANIZATION.id)).toEqual([]);
  expect(await emailsTo('bruno@acme.com.br', 'invitation')).toEqual([]);
});

test('the emails the API refuses stay in the field, and the others are invited', async ({
  page,
}) => {
  await addMember(FAKE_ORGANIZATION.id, BIA, 'member');
  await openStep(page, INVITATIONS_STEP);

  await emailsField(page).fill('bruno@acme.com.br, bia@example.com');
  await button(page, 'Enviar convites').click();

  await expect(fieldError(page, 'Emails')).toHaveText(
    'Não foi possível convidar: bia@example.com',
  );
  await expect(emailsField(page)).toHaveValue('bia@example.com');
  await expect(formAlert(page)).toContainText(
    'Este email já é de um membro da organização',
  );
  await expect(page).toHaveURL(INVITATIONS_STEP);
  expect(
    (await invitationsOf(FAKE_ORGANIZATION.id)).map(({ email }) => email),
  ).toEqual(['bruno@acme.com.br']);
});

test('a failed email stops the invitations, the next ones kept in the field', async ({
  page,
}) => {
  await failNextInvitation();
  await openStep(page, INVITATIONS_STEP);

  await emailsField(page).fill('bruno@acme.com.br, carla@acme.com.br');
  await button(page, 'Enviar convites').click();

  await expect(fieldError(page, 'Emails')).toHaveText(
    'Não foi possível convidar: bruno@acme.com.br, carla@acme.com.br',
  );
  await expect(formAlert(page)).toContainText(
    'Não foi possível enviar o convite. Tente de novo.',
  );
  expect(await invitationsOf(FAKE_ORGANIZATION.id)).toEqual([]);
  // The second email was not sent: it would fail the same.
  const posts = (await requestsTo(INVITATIONS_ROUTE)).filter(
    ({ method }) => method === 'POST',
  );
  expect(posts).toHaveLength(1);
});

test('CA-61: the step Convites with more than 10 emails tells it, and invites no one', async ({
  page,
}) => {
  await openStep(page, INVITATIONS_STEP);

  await emailsField(page).fill(elevenEmails);
  await button(page, 'Enviar convites').click();

  await expect(fieldError(page, 'Emails')).toHaveText(
    'Convide até 10 pessoas de cada vez',
  );
  expect(await invitationsOf(FAKE_ORGANIZATION.id)).toEqual([]);
});

test('CA-62: skipping the invitations goes to the step Primeira tarefa, with none sent', async ({
  page,
}) => {
  await openStep(page, INVITATIONS_STEP);
  await emailsField(page).fill('bruno@acme.com.br');

  await link(page, 'Pular por agora').click();

  await expect(page).toHaveURL(TASK_STEP);
  await expectCurrent(page, 'Primeira tarefa');
  expect(await invitationsOf(FAKE_ORGANIZATION.id)).toEqual([]);
});

test('CA-63: the step Primeira tarefa creates it in the active organization and opens it with the notice', async ({
  page,
}) => {
  await openStep(page, TASK_STEP);

  await titleField(page).fill('Revisar o contrato do fornecedor');
  await button(page, 'Criar tarefa').click();

  const created = 'Tarefa Revisar o contrato do fornecedor criada';
  await expect(noticeToast(page, created).getByRole('status')).toHaveText(
    created,
  );
  const [task] = await readTasks();
  expect(task).toMatchObject({
    organizationId: FAKE_ORGANIZATION.id,
    title: 'Revisar o contrato do fornecedor',
  });
  await expect(page).toHaveURL(new RegExp(`/tasks/${task.id}(\\?.*)?$`));
});

test('CA-64: skipping the first task opens the tasks', async ({ page }) => {
  await openStep(page, TASK_STEP);

  await link(page, 'Pular por agora').click();

  await expect(page).toHaveURL('/tasks');
  expect(await readTasks()).toEqual([]);
});

test('CA-66: Voltar goes to the step before, with the name of now in the field', async ({
  page,
}) => {
  await openStep(page, ORGANIZATION_STEP);
  await nameField(page).fill('Acme Ltda');
  await button(page, 'Continuar').click();
  await expect(page).toHaveURL(INVITATIONS_STEP);

  await link(page, 'Voltar').click();

  await expect(page).toHaveURL(ORGANIZATION_STEP);
  await expectCurrent(page, 'Organização');
  await expect(nameField(page)).toHaveValue('Acme Ltda');
});

test('Voltar in the step Primeira tarefa goes to the step Convites', async ({
  page,
}) => {
  await openStep(page, TASK_STEP);

  await link(page, 'Voltar').click();

  await expect(page).toHaveURL(INVITATIONS_STEP);
  await expectCurrent(page, 'Convites');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('CA-65: the three steps work, and the organization and the task are there', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);
    await page.goto(ORGANIZATION_STEP);

    await nameField(page).fill('Acme Ltda');
    await button(page, 'Continuar').click();
    await expect(page).toHaveURL(INVITATIONS_STEP);
    await link(page, 'Pular por agora').click();
    await expect(page).toHaveURL(TASK_STEP);
    await titleField(page).fill('Agendar reunião');
    await button(page, 'Criar tarefa').click();

    await expect(page).toHaveURL(/\/tasks\/[^?]+\?notice=task-created/);
    expect((await readOrganization(FAKE_ORGANIZATION.id)).name).toBe(
      'Acme Ltda',
    );
    expect(await readTasks()).toMatchObject([
      { organizationId: FAKE_ORGANIZATION.id, title: 'Agendar reunião' },
    ]);
  });

  test('CA-58: the name empty shows the error of the server', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);
    await page.goto(ORGANIZATION_STEP);

    await nameField(page).fill('');
    await button(page, 'Continuar').click();

    await expect(fieldError(page, 'Nome da organização')).toHaveText(
      'Informe o nome da organização',
    );
    expect((await readOrganization(FAKE_ORGANIZATION.id)).name).toBe('Acme');
  });

  test('CA-60: an invalid email shows the error of the server', async ({
    page,
  }) => {
    await signInWithoutJavaScript(page);
    await page.goto(INVITATIONS_STEP);

    await emailsField(page).fill('bruno@acme.com.br, carla@');
    await button(page, 'Enviar convites').click();

    await expect(fieldError(page, 'Emails')).toHaveText(
      'Confira os emails: carla@',
    );
    await expect(emailsField(page)).toHaveValue('bruno@acme.com.br, carla@');
    expect(await invitationsOf(FAKE_ORGANIZATION.id)).toEqual([]);
  });
});

test.describe('where the page goes', () => {
  test('without a step, to the first step left', async ({ page }) => {
    await signUp(page);
    await page.goto(await verificationLink());
    await page.getByRole('button', { name: 'Confirmar email' }).click();
    await expect(page).toHaveURL(ORGANIZATION_STEP);

    await page.goto('/getting-started');

    // The organization of the sign-up keeps its name: Organização is left.
    await expect(page).toHaveURL(ORGANIZATION_STEP);

    await nameField(page).fill('Carla Ltda');
    await button(page, 'Continuar').click();
    await expect(page).toHaveURL(INVITATIONS_STEP);
    await page.goto('/getting-started');

    await expect(page).toHaveURL(INVITATIONS_STEP);
  });

  test('without a step, by the data of the organization, to the step left after', async ({
    page,
  }) => {
    // Acme is not named as the organization of a sign-up, and has a task.
    await createTask({ title: 'Agendar reunião' });
    await openStep(page, '/getting-started');

    await expect(page).toHaveURL(INVITATIONS_STEP);

    await invite('bruno@acme.com.br');
    await page.goto('/getting-started');

    // With every step done, the first one.
    await expect(page).toHaveURL(ORGANIZATION_STEP);
  });

  test('with a step that is not one, to the first step left', async ({
    page,
  }) => {
    await openStep(page, '/getting-started?step=other');

    await expect(page).toHaveURL(INVITATIONS_STEP);
  });

  test('for who is not the owner of the active organization, to the start', async ({
    page,
  }) => {
    await addMember(FAKE_ORGANIZATION.id, BIA, 'admin');
    await signIn(page, BIA);

    await page.goto(ORGANIZATION_STEP);

    await expect(page).toHaveURL('/');
  });

  test('without a session, to the login, which comes back', async ({
    page,
  }) => {
    await page.goto(INVITATIONS_STEP);

    await expect(page).toHaveURL(
      `/login?next=${encodeURIComponent(INVITATIONS_STEP)}`,
    );
  });

  test('a step already done shows as any other', async ({ page }) => {
    await createOrganization('Globex', [{ email: BIA, role: 'owner' }]);
    await signIn(page, BIA);

    await page.goto(TASK_STEP);

    await expectCurrent(page, 'Primeira tarefa');
    await expectDone(page, 'Convites');
  });
});

test.describe('the trail in a narrow window', () => {
  test('shows only the name of the current step, and names the four', async ({
    page,
  }) => {
    await openStep(page, INVITATIONS_STEP, { narrow: true });
    // The width of the name: a name only for screen readers is of 1px.
    const widthOf = async (name: string) =>
      (await trail(page).getByText(name).first().boundingBox())?.width ?? 0;

    await expectCurrent(page, 'Convites');
    expect(await widthOf('Convites')).toBeGreaterThan(1);
    for (const name of ['Email confirmado', 'Organização', 'Primeira tarefa']) {
      expect(await widthOf(name)).toBeLessThanOrEqual(1);
    }
    await expectDone(page, 'Email confirmado');
    await expectDone(page, 'Organização');
    await expect(trailItem(page, 'Primeira tarefa')).not.toContainText('feita');
  });
});

test.describe('accessibility', () => {
  for (const [name, path] of [
    ['Organização', ORGANIZATION_STEP],
    ['Convites', INVITATIONS_STEP],
    ['Primeira tarefa', TASK_STEP],
  ]) {
    test(`the step ${name} has no violation`, async ({ page }) => {
      await openStep(page, path);
      await expect(heading(page)).toHaveText(name);

      expect(await violationsOf(page)).toEqual([]);
    });
  }

  test('the step Convites has no violation with the error of the field', async ({
    page,
  }) => {
    await openStep(page, INVITATIONS_STEP);
    await emailsField(page).fill('bruno@acme.com.br, carla@');
    await button(page, 'Enviar convites').click();
    await expect(fieldError(page, 'Emails')).toBeVisible();

    expect(await violationsOf(page)).toEqual([]);
  });

  test.describe('in a narrow window', () => {
    test('the step Convites has no violation', async ({ page }) => {
      await openStep(page, INVITATIONS_STEP, { narrow: true });
      await expect(heading(page)).toHaveText('Convites');

      expect(await violationsOf(page)).toEqual([]);
    });
  });
});
