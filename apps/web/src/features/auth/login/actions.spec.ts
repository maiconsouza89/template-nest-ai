import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import {
  ORGANIZATION_COOKIE,
  ORGANIZATION_COOKIE_MAX_AGE,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from '@/lib/session/cookie';
import {
  FAKE_ACCOUNTS,
  FAKE_ORGANIZATION,
  FAKE_SESSION_MAX_AGE,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { problem } from '../../../../test/problem';
import { useFakeApi } from '../../../../test/unit-api';
import { login } from './actions';
import { INITIAL_LOGIN_STATE } from './login-form-state';

vi.mock('next/headers', () => ({ cookies: vi.fn(), headers: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

// As Next: a redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';
const BIA = 'bia@example.com';

const loginForm = (fields: Record<string, string>) => {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
};

const submit = (fields: Record<string, string>) =>
  login(INITIAL_LOGIN_STATE, loginForm(fields));

const OF_ANA = { email: ANA, password: FAKE_ACCOUNTS[ANA] };

describe('CA-21: login', () => {
  const fake = useFakeApi();
  // The cookies of the browser, by name.
  const jar = new Map<string, string>();
  const set = vi.fn();

  const browserSends = (sent: Record<string, string>) =>
    vi
      .mocked(headers)
      .mockResolvedValue(
        new Headers(sent) as unknown as Awaited<ReturnType<typeof headers>>,
      );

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
    browserSends({});
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  const report = async () =>
    (await fake.drive('GET', '/__auth')) as FakeAuthReport;

  it('writes the cookie of the session, for as long as the API keeps it, and goes to the account', async () => {
    await expect(submit(OF_ANA)).rejects.toBe(REDIRECTED);

    expect(set).toHaveBeenCalledWith(
      SESSION_COOKIE,
      expect.stringMatching(/^[\w-]{43}$/),
      { ...SESSION_COOKIE_OPTIONS, maxAge: FAKE_SESSION_MAX_AGE },
    );
    expect((await report()).sessions).toEqual([{ email: ANA, ended: false }]);
    expect(redirect).toHaveBeenCalledExactlyOnceWith('/account');
  });

  it('chooses the active organization again, whatever the cookie of the session before says', async () => {
    jar.set(ORGANIZATION_COOKIE, 'of-another-session');

    await expect(submit(OF_ANA)).rejects.toBe(REDIRECTED);

    expect(set).toHaveBeenCalledWith(
      ORGANIZATION_COOKIE,
      FAKE_ORGANIZATION.id,
      { ...SESSION_COOKIE_OPTIONS, maxAge: ORGANIZATION_COOKIE_MAX_AGE },
    );
  });

  it('goes to the next of the form', async () => {
    await expect(submit({ ...OF_ANA, next: '/tasks?page=2' })).rejects.toBe(
      REDIRECTED,
    );

    expect(redirect).toHaveBeenCalledExactlyOnceWith('/tasks?page=2');
  });

  it('goes to the next of the page the form came from, without one in the form', async () => {
    browserSends({ referer: 'https://web.example.com/login?next=%2Ftasks' });

    await expect(submit(OF_ANA)).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledExactlyOnceWith('/tasks');
  });

  it('does not lead to another site', async () => {
    await expect(
      submit({ ...OF_ANA, next: '//evil.example.com' }),
    ).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledExactlyOnceWith('/account');
  });

  it('ends the session the browser had', async () => {
    jar.set(SESSION_COOKIE, await fake.signIn(ANA));

    await expect(
      submit({ email: BIA, password: FAKE_ACCOUNTS[BIA] }),
    ).rejects.toBe(REDIRECTED);

    expect((await report()).sessions).toEqual([
      { email: ANA, ended: true },
      { email: BIA, ended: false },
    ]);
  });

  it('repeats the IP of the browser to the API, in every call', async () => {
    // What the proxy in front of the web sends.
    browserSends({ 'x-forwarded-for': '203.0.113.7' });

    await expect(submit(OF_ANA)).rejects.toBe(REDIRECTED);

    const { requests } = await report();
    expect(requests).not.toEqual([]);
    for (const request of requests) {
      expect(request.headers['x-forwarded-for']).toBe('203.0.113.7');
    }
  });

  it('refuses a wrong password, keeping the email and the session the browser had', async () => {
    jar.set(SESSION_COOKIE, await fake.signIn(ANA));

    await expect(
      submit({ email: BIA, password: 'senha-errada-000' }),
    ).resolves.toEqual({
      values: { email: BIA },
      formError: 'Email ou senha incorretos.',
    });

    expect((await report()).sessions).toEqual([{ email: ANA, ended: false }]);
    expect(set).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('asks for the empty fields, without calling the API', async () => {
    await expect(submit({ email: '', password: '' })).resolves.toEqual({
      values: { email: '' },
      fieldErrors: {
        email: 'Informe seu email',
        password: 'Informe sua senha',
      },
    });

    expect((await report()).requests).toEqual([]);
  });

  it('refuses what is not an email, without calling the API', async () => {
    await expect(submit({ ...OF_ANA, email: 'ana@' })).resolves.toEqual({
      values: { email: 'ana@' },
      fieldErrors: { email: 'Informe um email válido' },
    });

    expect((await report()).requests).toEqual([]);
  });

  it('shows the refusal of the API of a field on it', async () => {
    // The fake API answers 401 for any email it does not know.
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      Response.json(
        problem('validation_error', [
          { path: 'email', message: 'Invalid email.' },
        ]),
        { status: 400 },
      ),
    );

    await expect(submit(OF_ANA)).resolves.toEqual({
      values: { email: ANA },
      fieldErrors: { email: 'Informe um email válido' },
    });
  });

  it('asks to wait after too many attempts', async () => {
    await fake.drive('POST', '/__auth', { refuseNextLogin: true });

    await expect(submit(OF_ANA)).resolves.toEqual({
      values: { email: ANA },
      formError: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
    });
  });

  it('tells, in the form, when the API does not answer', async () => {
    fake.setState('offline');

    await expect(submit(OF_ANA)).resolves.toEqual({
      values: { email: ANA },
      formError: GENERIC_ERROR,
    });

    expect(redirect).not.toHaveBeenCalled();
  });
});
