import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { PASSWORD_RESET_LOGIN_PATH } from '@/lib/navigation';
import { EXPIRED_SESSION_COOKIE, SESSION_COOKIE } from '@/lib/session/cookie';
import { openSession } from '@/lib/session/sign-in';
import { FAKE_ACCOUNTS, type FakeAuthReport } from '../../../../test/fake-api';
import { problem } from '../../../../test/problem';
import { useFakeApi } from '../../../../test/unit-api';
import { requestPasswordReset, resetPassword } from './actions';
import { INITIAL_FORGOT_PASSWORD_STATE } from './password-reset-form-state';

vi.mock('next/headers', () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

// As Next: a redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';
const NEW_PASSWORD = 'uma-senha-nova-da-ana';

const formOf = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

const askLink = (email: string) =>
  requestPasswordReset(INITIAL_FORGOT_PASSWORD_STATE, formOf({ email }));

describe('CA-21: the actions of the password reset', () => {
  const fake = useFakeApi();
  const set = vi.fn();
  /** The token of the session cookie of the browser, if any. */
  let session: string | undefined;

  beforeEach(() => {
    session = undefined;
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

  const report = async () =>
    (await fake.drive('GET', '/__auth')) as FakeAuthReport;

  describe('requestPasswordReset', () => {
    it('asks the API for the link', async () => {
      await expect(askLink(ANA)).resolves.toEqual({
        values: { email: ANA },
        sent: true,
      });

      expect((await report()).emails).toMatchObject([
        { kind: 'password-reset', to: ANA },
      ]);
    });

    it('answers the same for an email with no account', async () => {
      await expect(askLink('ninguem@example.com')).resolves.toEqual({
        values: { email: 'ninguem@example.com' },
        sent: true,
      });

      expect((await report()).emails).toEqual([]);
    });

    it.each([
      ['', 'Informe seu email'],
      ['ana@', 'Informe um email válido'],
    ])(
      'refuses the email "%s", without calling the API',
      async (email, message) => {
        await expect(askLink(email)).resolves.toEqual({
          values: { email },
          fieldErrors: { email: message },
        });

        expect((await report()).requests).toEqual([]);
      },
    );

    it('shows the refusal of the API of the email on its field', async () => {
      // The fake API only refuses an empty one, which never gets there.
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
        Response.json(
          problem('validation_error', [
            { path: 'email', message: 'Invalid email.' },
          ]),
          { status: 400 },
        ),
      );

      await expect(askLink(ANA)).resolves.toEqual({
        values: { email: ANA },
        fieldErrors: { email: 'Informe um email válido' },
      });
    });

    it('asks to wait, once too many links were asked for', async () => {
      for (let asked = 0; asked < 5; asked += 1) await askLink(ANA);

      await expect(askLink(ANA)).resolves.toEqual({
        values: { email: ANA },
        formError: 'Aguarde alguns minutos para pedir outro link.',
      });
    });

    it('tells, in the form, when the API does not answer', async () => {
      fake.setState('offline');

      await expect(askLink(ANA)).resolves.toEqual({
        values: { email: ANA },
        formError: GENERIC_ERROR,
      });
    });
  });

  describe('resetPassword', () => {
    const submit = (fields: Record<string, string> = {}) =>
      resetPassword(
        { values: {} },
        formOf({
          token: 'a-token',
          password: NEW_PASSWORD,
          passwordConfirmation: NEW_PASSWORD,
          ...fields,
        }),
      );

    const linkOfAna = async () => {
      await askLink(ANA);
      return fake.lastToken('password-reset', ANA);
    };

    const canLogin = async (password: string) =>
      (await openSession(fake.client(), { email: ANA, password })).ok;

    it('changes the password, and goes to the login, telling it', async () => {
      await expect(submit({ token: await linkOfAna() })).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledExactlyOnceWith(
        PASSWORD_RESET_LOGIN_PATH,
      );
      expect(await canLogin(NEW_PASSWORD)).toBe(true);
      expect(await canLogin(FAKE_ACCOUNTS[ANA])).toBe(false);
    });

    it('ends the session of the browser, though of another account, and drops its cookie', async () => {
      session = await fake.signIn(BIA);

      await expect(submit({ token: await linkOfAna() })).rejects.toBe(
        REDIRECTED,
      );

      expect((await report()).sessions).toEqual([{ email: BIA, ended: true }]);
      expect(set).toHaveBeenCalledExactlyOnceWith(...EXPIRED_SESSION_COOKIE);
    });

    it('asks for the empty fields, without calling the API', async () => {
      await expect(
        submit({ password: '', passwordConfirmation: '' }),
      ).resolves.toEqual({
        values: {},
        fieldErrors: {
          password: 'Crie uma senha nova',
          passwordConfirmation: 'Confirme a senha nova',
        },
      });

      expect((await report()).requests).toEqual([]);
    });

    it('refuses a different confirmation, without calling the API', async () => {
      await expect(
        submit({ passwordConfirmation: 'outra-senha-qualquer' }),
      ).resolves.toEqual({
        values: {},
        fieldErrors: { passwordConfirmation: 'As senhas não conferem' },
      });

      expect((await report()).requests).toEqual([]);
    });

    it('shows the refusal of the API of the password on its field', async () => {
      await expect(
        submit({
          token: await linkOfAna(),
          password: 'curta',
          passwordConfirmation: 'curta',
        }),
      ).resolves.toEqual({
        values: {},
        fieldErrors: { password: 'Use de 12 a 128 caracteres' },
      });

      expect(redirect).not.toHaveBeenCalled();
    });

    it('tells a link already used is of no use', async () => {
      const token = await linkOfAna();
      await expect(submit({ token })).rejects.toBe(REDIRECTED);

      await expect(submit({ token })).resolves.toEqual({
        values: {},
        invalidLink: true,
      });
    });

    it('tells the same of a token the API refuses as a value', async () => {
      await expect(submit({ token: '' })).resolves.toEqual({
        values: {},
        invalidLink: true,
      });
    });

    it('tells, in the form, when the API does not answer', async () => {
      session = await fake.signIn(ANA);
      fake.setState('offline');

      await expect(submit()).resolves.toEqual({
        values: {},
        formError: GENERIC_ERROR,
      });

      expect(set).not.toHaveBeenCalled();
      expect(redirect).not.toHaveBeenCalled();
    });
  });
});
