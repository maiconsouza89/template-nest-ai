import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import {
  type GettingStartedStep,
  gettingStartedPath,
  taskCreatedPath,
} from '@/lib/navigation';
import { EXPIRED_SESSION_COOKIE, SESSION_COOKIE } from '@/lib/session/cookie';
import { loginPath } from '@/lib/session/safe-next';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { problem } from '../../../../test/problem';
import { useFakeApi } from '../../../../test/unit-api';
import {
  invitationsStepAction,
  organizationStepAction,
  taskStepAction,
} from './actions';

vi.mock('next/headers', () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

// As Next: a redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
// The owner of Acme, its only organization.
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const ACME = FAKE_ORGANIZATION.id;

const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

const rename = (name: string) =>
  organizationStepAction(
    { values: { name: '' } },
    formOf({ organizationId: ACME, name }),
  );

const invite = (emails: string, role = 'member') =>
  invitationsStepAction(
    { values: { emails: '', role: 'member' } },
    formOf({ organizationId: ACME, emails, role }),
  );

const create = (title: string) =>
  taskStepAction({ values: { title: '' } }, formOf({ title }));

// Each step with a value it takes.
const STEPS: [GettingStartedStep, () => Promise<unknown>][] = [
  ['organization', () => rename('Padaria')],
  ['invitations', () => invite('caio@example.com')],
  ['task', () => create('Comprar pão')],
];

describe('CA-21: the actions of the getting started', () => {
  const fake = useFakeApi();
  const set = vi.fn();
  /** The token of the session cookie of the browser, if any. */
  let session: string | undefined;

  beforeEach(async () => {
    session = await fake.signIn(ANA);
    set.mockReset();
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        name === SESSION_COOKIE && session
          ? { name, value: session }
          : undefined,
      set,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(headers).mockResolvedValue(
      new Headers() as unknown as Awaited<ReturnType<typeof headers>>,
    );
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  /** The calls of `method` to the API, by their path, but for the login. */
  const callsOf = async (method: string) =>
    ((await fake.drive('GET', '/__auth')) as FakeAuthReport).requests
      .filter(
        (request) =>
          request.method === method && !request.path.endsWith('/auth/login'),
      )
      .map(({ path }) => path);

  const invitations = async () =>
    (
      await fake
        .client(session)
        .GET('/api/v1/organizations/{organizationId}/invitations', {
          params: { path: { organizationId: ACME } },
        })
    ).data?.items.map(({ email, role }) => ({ email, role }));

  const unverify = () => fake.drive('POST', '/__auth/unverify', { email: ANA });

  describe.each(STEPS)('CA-21: the step %s', (step, submit) => {
    it('goes to the login without a session, back to the step', async () => {
      session = undefined;

      await expect(submit()).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        loginPath(gettingStartedPath(step)),
      );
    });

    it('drops the cookie of a session the API refused, and goes to the login, back to the step', async () => {
      await fake.drive('POST', '/__auth/revoke');

      await expect(submit()).rejects.toBe(REDIRECTED);

      expect(set).toHaveBeenCalledExactlyOnceWith(...EXPIRED_SESSION_COOKIE);
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        loginPath(gettingStartedPath(step)),
      );
    });

    it('tells, in the form, when the API does not answer', async () => {
      fake.setState('offline');

      await expect(submit()).resolves.toMatchObject({
        formError: GENERIC_ERROR,
      });

      expect(redirect).not.toHaveBeenCalled();
    });
  });

  describe('organizationStepAction', () => {
    it('renames the organization, and goes to the step Convites', async () => {
      await expect(rename('Padaria')).rejects.toBe(REDIRECTED);

      const { data } = await fake.client(session).GET('/api/v1/organizations');
      expect(data?.items).toMatchObject([{ id: ACME, name: 'Padaria' }]);
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        gettingStartedPath('invitations'),
      );
    });

    it('asks for the name, without calling the API, for one of spaces', async () => {
      await expect(rename('   ')).resolves.toEqual({
        values: { name: '   ' },
        fieldErrors: { name: 'Informe o nome da organização' },
      });

      expect(await callsOf('PATCH')).toEqual([]);
    });

    it('shows the refusal of the API of the name on its field', async () => {
      const name = 'a'.repeat(101);

      await expect(rename(name)).resolves.toEqual({
        values: { name },
        fieldErrors: { name: 'Use um nome de 1 a 100 caracteres' },
      });
    });

    it('asks to confirm the email, for an account not verified', async () => {
      await unverify();

      await expect(rename('Padaria')).resolves.toEqual({
        values: { name: 'Padaria' },
        formError: 'Confirme seu email para mudar a organização.',
        unverified: true,
      });
    });

    it('tells, in the form, the organization is not one of the account', async () => {
      session = await fake.signIn(BIA);

      await expect(rename('Padaria')).resolves.toEqual({
        values: { name: 'Padaria' },
        formError: 'Organização não encontrada',
      });
    });

    it('goes to the start when the role no longer may rename it', async () => {
      await fake.addMember(BIA, 'member');
      session = await fake.signIn(BIA);

      await expect(rename('Padaria')).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith('/');
    });
  });

  describe('invitationsStepAction', () => {
    it('invites each email with the role chosen, and goes to the step Primeira tarefa', async () => {
      await expect(
        invite('caio@example.com, duda@example.com', 'admin'),
      ).rejects.toBe(REDIRECTED);

      expect(await invitations()).toEqual([
        { email: 'caio@example.com', role: 'admin' },
        { email: 'duda@example.com', role: 'admin' },
      ]);
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        gettingStartedPath('task'),
      );
    });

    it('invites as a member for a role that is not of the list', async () => {
      await expect(invite('caio@example.com', 'owner')).rejects.toBe(
        REDIRECTED,
      );

      expect(await invitations()).toEqual([
        { email: 'caio@example.com', role: 'member' },
      ]);
    });

    it.each([
      ['with no email', ' , ', 'Informe ao menos um email'],
      [
        'with one that is not an email',
        'caio@example.com, caio@',
        'Confira os emails: caio@',
      ],
      [
        'CA-61 (007-layout-moderno): with more than 10',
        Array.from({ length: 11 }, (_, n) => `p${n}@example.com`).join(','),
        'Convide até 10 pessoas de cada vez',
      ],
    ])(
      '%s, invites nobody, without calling the API',
      async (_, emails, message) => {
        await expect(invite(emails)).resolves.toEqual({
          values: { emails, role: 'member' },
          fieldErrors: { emails: message },
        });

        expect(await callsOf('POST')).toEqual([]);
      },
    );

    it('goes on after an email the API refuses, which stays in the field', async () => {
      await expect(
        invite(`${ANA}, caio@example.com`, 'admin'),
      ).resolves.toEqual({
        values: { emails: ANA, role: 'admin' },
        formError: 'Este email já é de um membro da organização',
        notInvited: `Não foi possível convidar: ${ANA}`,
      });

      expect(await invitations()).toEqual([
        { email: 'caio@example.com', role: 'admin' },
      ]);
    });

    it('goes on after an email the API finds invalid, which stays in the field', async () => {
      // The action stops before any call every email the fake API refuses.
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        Response.json(
          problem('validation_error', [
            { path: 'email', message: 'Invalid email.' },
          ]),
          { status: 400 },
        ),
      );

      await expect(
        invite('caio@example.com, duda@example.com'),
      ).resolves.toEqual({
        values: { emails: 'caio@example.com', role: 'member' },
        formError: GENERIC_ERROR,
        notInvited: 'Não foi possível convidar: caio@example.com',
      });

      expect(await invitations()).toEqual([
        { email: 'duda@example.com', role: 'member' },
      ]);
    });

    it('tells why the first email was refused, not the last', async () => {
      await fake.drive('POST', '/__invitations/fail-next');

      await expect(invite(`${ANA}, caio@example.com`)).resolves.toMatchObject({
        values: { emails: `${ANA}, caio@example.com` },
        formError: 'Este email já é de um membro da organização',
      });
    });

    it('stops at a refusal the next emails would meet too, keeping them', async () => {
      await fake.drive('POST', '/__invitations/fail-next');

      await expect(
        invite('caio@example.com, duda@example.com'),
      ).resolves.toEqual({
        values: {
          emails: 'caio@example.com, duda@example.com',
          role: 'member',
        },
        formError: 'Não foi possível enviar o convite. Tente de novo.',
        notInvited:
          'Não foi possível convidar: caio@example.com, duda@example.com',
      });

      expect(await callsOf('POST')).toHaveLength(1);
    });

    it('asks to confirm the email, for an account not verified', async () => {
      await unverify();

      await expect(invite('caio@example.com')).resolves.toEqual({
        values: { emails: 'caio@example.com', role: 'member' },
        formError: 'Confirme seu email para mudar a organização.',
        unverified: true,
        notInvited: 'Não foi possível convidar: caio@example.com',
      });
    });

    it('tells, in the form, the organization is not one of the account, keeping the emails', async () => {
      session = await fake.signIn(BIA);

      await expect(
        invite('caio@example.com, duda@example.com'),
      ).resolves.toEqual({
        values: {
          emails: 'caio@example.com, duda@example.com',
          role: 'member',
        },
        formError: 'Organização não encontrada',
        notInvited:
          'Não foi possível convidar: caio@example.com, duda@example.com',
      });
    });

    it('goes to the start when the role no longer may invite', async () => {
      await fake.addMember(BIA, 'member');
      session = await fake.signIn(BIA);

      await expect(invite('caio@example.com')).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith('/');
    });
  });

  describe('taskStepAction', () => {
    it('creates the task in the active organization, and goes to its page, telling it', async () => {
      await expect(create('Comprar pão')).rejects.toBe(REDIRECTED);

      const { data } = await fake
        .client(session)
        .GET('/api/v1/organizations/{organizationId}/tasks', {
          params: { path: { organizationId: ACME } },
        });
      expect(data?.items).toMatchObject([{ title: 'Comprar pão' }]);
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        taskCreatedPath(data!.items[0].id, 'Comprar pão'),
      );
    });

    it('asks for the title, without calling the API, for one of spaces', async () => {
      await expect(create('   ')).resolves.toEqual({
        values: { title: '   ' },
        fieldErrors: { title: 'Informe o título da tarefa' },
      });

      expect(await callsOf('GET')).toEqual([]);
      expect(await callsOf('POST')).toEqual([]);
    });

    it('shows the refusal of the API of the title on its field', async () => {
      const title = 'a'.repeat(201);

      await expect(create(title)).resolves.toEqual({
        values: { title },
        fieldErrors: { title: 'Use um título de 1 a 200 caracteres' },
      });
    });

    it('tells, on the field, the title is the one of another task', async () => {
      await expect(create('Comprar pão')).rejects.toBe(REDIRECTED);

      await expect(create('Comprar pão')).resolves.toEqual({
        values: { title: 'Comprar pão' },
        fieldErrors: {
          title: 'Já existe uma tarefa com este título na organização',
        },
      });
    });

    it('asks to confirm the email, for an account not verified', async () => {
      await unverify();

      await expect(create('Comprar pão')).resolves.toEqual({
        values: { title: 'Comprar pão' },
        formError: 'Confirme seu email para mudar as tarefas.',
        unverified: true,
      });
    });

    it('goes to the login, back to the step, when the session ends before the task is created', async () => {
      const { fetch } = globalThis;
      // Only after the first call, the one that reads the active organization.
      vi.spyOn(globalThis, 'fetch').mockImplementationOnce(async (...args) => {
        const response = await fetch(...args);
        await fake.drive('POST', '/__auth/revoke');
        return response;
      });

      await expect(create('Comprar pão')).rejects.toBe(REDIRECTED);

      expect(await callsOf('POST')).toEqual([
        `/api/v1/organizations/${ACME}/tasks`,
      ]);
      expect(set).toHaveBeenCalledExactlyOnceWith(...EXPIRED_SESSION_COOKIE);
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        loginPath(gettingStartedPath('task')),
      );
    });

    it('goes to the start without an organization', async () => {
      session = await fake.signIn(BIA);

      await expect(create('Comprar pão')).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith('/');
    });

    it('goes to the start with several organizations, none chosen', async () => {
      await fake.drive('POST', '/__organizations', {
        name: 'Globex',
        members: [{ email: ANA, role: 'member' }],
      });

      await expect(create('Comprar pão')).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith('/');
      expect(await callsOf('POST')).toEqual([]);
    });
  });
});
