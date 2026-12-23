import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import {
  invitationAcceptedPath,
  REGISTERED_LOGIN_PATH,
} from '@/lib/navigation';
import { EXPIRED_SESSION_COOKIE, SESSION_COOKIE } from '@/lib/session/cookie';
import { DEFAULT_NEXT } from '@/lib/session/safe-next';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { problem } from '../../../../test/problem';
import { useFakeApi } from '../../../../test/unit-api';
import { register, registerFromInvitation } from './actions';
import { findOnlyOrganization } from './find-only-organization.api';
import {
  INITIAL_INVITATION_REGISTER_STATE,
  INITIAL_REGISTER_STATE,
} from './register-form-state';

vi.mock('next/headers', () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('./find-only-organization.api', { spy: true });

// As Next: a redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';
const CAIO = 'caio@example.com';

const OF_CAIO = {
  name: 'Caio Lima',
  email: CAIO,
  password: 'senha-do-caio-123',
};

const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

describe('CA-21: the actions of the sign-up', () => {
  const fake = useFakeApi();
  // The cookies of the browser, by name.
  const jar = new Map<string, string>();
  const set = vi.fn();

  beforeEach(() => {
    jar.clear();
    set
      .mockReset()
      .mockImplementation((name: string, value: string) =>
        jar.set(name, value),
      );
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        jar.has(name) ? { name, value: jar.get(name) } : undefined,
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

  const report = async () =>
    (await fake.drive('GET', '/__auth')) as FakeAuthReport;

  /** The account the browser is signed in to, as the API says. */
  const signedInAs = async () =>
    (await fake.client(jar.get(SESSION_COOKIE)).GET('/api/v1/users/me')).data;

  describe('register', () => {
    const submit = (fields: Record<string, string> = {}) =>
      register(INITIAL_REGISTER_STATE, formOf({ ...OF_CAIO, ...fields }));

    it('creates the account, signs in to it and goes to the account', async () => {
      await expect(submit()).rejects.toBe(REDIRECTED);

      expect(await signedInAs()).toMatchObject({
        name: 'Caio Lima',
        email: CAIO,
        emailVerified: false,
      });
      expect(redirect).toHaveBeenCalledExactlyOnceWith(DEFAULT_NEXT);
    });

    it('sends no name of an organization: the account owns "Minha organização"', async () => {
      await expect(submit()).rejects.toBe(REDIRECTED);

      const { data } = await fake
        .client(jar.get(SESSION_COOKIE))
        .GET('/api/v1/organizations');
      expect(data?.items).toMatchObject([
        { name: 'Minha organização', role: 'owner' },
      ]);
    });

    it('ends the session the browser had', async () => {
      jar.set(SESSION_COOKIE, await fake.signIn(ANA));

      await expect(submit()).rejects.toBe(REDIRECTED);

      expect((await report()).sessions).toEqual([
        { email: ANA, ended: true },
        { email: CAIO, ended: false },
      ]);
    });

    it('goes to the login, telling the account was created, when only the sign-in fails', async () => {
      jar.set(SESSION_COOKIE, await fake.signIn(ANA));
      await fake.drive('POST', '/__auth', { refuseNextLogin: true });

      await expect(submit()).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(REGISTERED_LOGIN_PATH);
      // The account exists, and the session of before is over.
      const { emails, sessions } = await report();
      expect(emails).toMatchObject([{ kind: 'email-verification', to: CAIO }]);
      expect(sessions).toEqual([{ email: ANA, ended: true }]);
      expect(set).toHaveBeenCalledExactlyOnceWith(...EXPIRED_SESSION_COOKIE);
    });

    it('asks for the empty fields, without calling the API', async () => {
      await expect(
        submit({ name: '', email: '', password: '' }),
      ).resolves.toEqual({
        values: { name: '', email: '' },
        fieldErrors: {
          name: 'Informe o seu nome',
          email: 'Informe seu email',
          password: 'Crie uma senha',
        },
      });

      expect((await report()).requests).toEqual([]);
    });

    it('shows the refusals of the API of the fields on them', async () => {
      await expect(submit({ name: '   ', password: 'curta' })).resolves.toEqual(
        {
          values: { name: '   ', email: CAIO },
          fieldErrors: {
            name: 'Use um nome de 1 a 100 caracteres',
            password: 'Use de 12 a 128 caracteres',
          },
        },
      );

      expect(redirect).not.toHaveBeenCalled();
    });

    it('tells the email has an account, leaving the session the browser had', async () => {
      jar.set(SESSION_COOKIE, await fake.signIn(ANA));

      await expect(submit({ email: ANA })).resolves.toEqual({
        values: { name: 'Caio Lima', email: ANA },
        formError: 'Já existe uma conta com este email.',
        emailTaken: true,
      });

      expect((await report()).sessions).toEqual([{ email: ANA, ended: false }]);
      expect(set).not.toHaveBeenCalled();
    });

    it('tells, in the form, when the API does not answer', async () => {
      fake.setState('offline');

      await expect(submit()).resolves.toEqual({
        values: { name: 'Caio Lima', email: CAIO },
        formError: GENERIC_ERROR,
        emailTaken: false,
      });

      expect(redirect).not.toHaveBeenCalled();
    });
  });

  describe('registerFromInvitation', () => {
    const submit = (fields: Record<string, string>) =>
      registerFromInvitation(
        INITIAL_INVITATION_REGISTER_STATE,
        formOf({ ...OF_CAIO, ...fields }),
      );

    const NO_LONGER_VALID = {
      values: { name: 'Caio Lima' },
      formError: 'Este convite não vale mais. Peça um novo a quem convidou.',
    };

    it('creates the account in the organization, and goes to the account, telling it', async () => {
      const invitationToken = await fake.invite(CAIO);

      await expect(submit({ invitationToken })).rejects.toBe(REDIRECTED);

      expect(await signedInAs()).toMatchObject({
        name: 'Caio Lima',
        email: CAIO,
        emailVerified: true,
      });
      expect((await report()).memberships).toContainEqual({
        organizationId: FAKE_ORGANIZATION.id,
        email: CAIO,
        role: 'member',
      });
      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        invitationAcceptedPath(FAKE_ORGANIZATION.id),
      );
    });

    it('goes to the account, telling nothing, without the organization joined', async () => {
      const invitationToken = await fake.invite(CAIO);
      vi.mocked(findOnlyOrganization).mockResolvedValueOnce(undefined);

      await expect(submit({ invitationToken })).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(DEFAULT_NEXT);
    });

    it('goes to the login, telling the account was created, when only the sign-in fails', async () => {
      const invitationToken = await fake.invite(CAIO);
      await fake.drive('POST', '/__auth', { refuseNextLogin: true });

      await expect(submit({ invitationToken })).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledExactlyOnceWith(REGISTERED_LOGIN_PATH);
    });

    it('asks for the empty fields, without calling the API', async () => {
      await expect(
        submit({ name: '', password: '', invitationToken: 'a-token' }),
      ).resolves.toEqual({
        values: { name: '' },
        fieldErrors: {
          name: 'Informe o seu nome',
          password: 'Crie uma senha',
        },
      });

      expect((await report()).requests).toEqual([]);
    });

    it('shows the refusal of the API of the password on its field', async () => {
      const invitationToken = await fake.invite(CAIO);

      await expect(
        submit({ invitationToken, password: 'curta' }),
      ).resolves.toEqual({
        values: { name: 'Caio Lima' },
        fieldErrors: { password: 'Use de 12 a 128 caracteres' },
      });
    });

    it('tells an invitation cancelled while filling the form is no longer valid', async () => {
      const invitationToken = await fake.invite(CAIO);
      await fake.drive('POST', '/__invitations/cancel');

      await expect(submit({ invitationToken })).resolves.toEqual(
        NO_LONGER_VALID,
      );
    });

    it('sends a form without a token as empty, whose refusal tells the same', async () => {
      // The fake API answers 422 for any token it does not know.
      const fetch = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(
          Response.json(
            problem('validation_error', [
              { path: 'invitationToken', message: 'Invalid token.' },
            ]),
            { status: 400 },
          ),
        );

      await expect(submit({})).resolves.toEqual(NO_LONGER_VALID);

      const request = fetch.mock.calls[0][0] as Request;
      expect(await request.json()).toEqual({ ...OF_CAIO, invitationToken: '' });
    });

    it('tells the invitation is for another email', async () => {
      const invitationToken = await fake.invite('duda@example.com');

      await expect(submit({ invitationToken })).resolves.toEqual({
        values: { name: 'Caio Lima' },
        formError: 'Este convite é para outro email.',
        emailTaken: false,
      });
    });

    it('tells the email has an account', async () => {
      const invitationToken = await fake.invite(ANA);

      await expect(
        submit({ invitationToken, email: ANA }),
      ).resolves.toMatchObject({
        formError: 'Já existe uma conta com este email.',
        emailTaken: true,
      });
    });

    it('tells, in the form, when the API does not answer', async () => {
      const invitationToken = await fake.invite(CAIO);
      fake.setState('offline');

      await expect(submit({ invitationToken })).resolves.toEqual({
        values: { name: 'Caio Lima' },
        formError: GENERIC_ERROR,
        emailTaken: false,
      });
    });
  });
});
