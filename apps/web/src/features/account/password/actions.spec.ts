import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { PASSWORD_CHANGED_PATH } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { writeSession } from '@/lib/session/session';
import { useFakeApi } from '../../../../test/unit-api';
import { changePasswordAction } from './actions';
import { INITIAL_CHANGE_PASSWORD_STATE } from './change-password-form-state';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));
vi.mock('@/lib/session/session', () => ({
  writeSession: vi.fn(),
  deleteSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

const NEW_PASSWORD = 'uma-senha-nova-da-ana';

const passwordForm = ({
  current = 'senha-da-ana-123',
  next = NEW_PASSWORD,
  confirmed = next,
}: { current?: string; next?: string; confirmed?: string } = {}) => {
  const form = new FormData();
  form.set('currentPassword', current);
  form.set('newPassword', next);
  form.set('newPasswordConfirmation', confirmed);
  return form;
};

describe('changePasswordAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(refresh).mockClear();
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession).mockReset();
    vi.mocked(writeSession).mockReset();
  });

  const signedIn = async () =>
    vi
      .mocked(getAuthenticatedApi)
      .mockResolvedValue(fake.client(await fake.signIn('ana@example.com')));

  it('writes the cookie of the new session and goes to the tab with the notice', async () => {
    await signedIn();

    await expect(
      changePasswordAction(INITIAL_CHANGE_PASSWORD_STATE, passwordForm()),
    ).rejects.toBe(REDIRECTED);

    expect(writeSession).toHaveBeenCalledWith({
      token: expect.stringMatching(/^[\w-]+$/),
      maxAge: expect.any(Number),
    });
    expect(redirect).toHaveBeenCalledWith(PASSWORD_CHANGED_PATH);
  });

  it('shows the wrong current password on its field', async () => {
    await signedIn();

    const state = await changePasswordAction(
      INITIAL_CHANGE_PASSWORD_STATE,
      passwordForm({ current: 'nao-e-a-senha' }),
    );

    expect(state).toEqual({
      values: {},
      fieldErrors: { currentPassword: 'Senha atual incorreta' },
    });
    expect(writeSession).not.toHaveBeenCalled();
  });

  it('refuses a different confirmation without calling the API', async () => {
    const state = await changePasswordAction(
      INITIAL_CHANGE_PASSWORD_STATE,
      passwordForm({ confirmed: 'outra-senha-qualquer' }),
    );

    expect(state).toEqual({
      values: {},
      fieldErrors: { newPasswordConfirmation: 'As senhas não conferem' },
    });
    expect(getAuthenticatedApi).not.toHaveBeenCalled();
  });

  it('asks for the empty fields without calling the API', async () => {
    const state = await changePasswordAction(
      INITIAL_CHANGE_PASSWORD_STATE,
      passwordForm({ current: '', next: '', confirmed: '' }),
    );

    expect(state).toEqual({
      values: {},
      fieldErrors: {
        currentPassword: 'Informe a senha atual',
        newPassword: 'Crie uma senha nova',
        newPasswordConfirmation: 'Confirme a senha nova',
      },
    });
    expect(getAuthenticatedApi).not.toHaveBeenCalled();
  });

  it('shows the refusal of the API of the new password on its field', async () => {
    await signedIn();

    const state = await changePasswordAction(
      INITIAL_CHANGE_PASSWORD_STATE,
      passwordForm({ next: 'curta' }),
    );

    expect(state).toEqual({
      values: {},
      fieldErrors: { newPassword: 'Use de 12 a 128 caracteres' },
    });
  });

  it('ends a session the API refused, back to the tab Security', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await changePasswordAction(INITIAL_CHANGE_PASSWORD_STATE, passwordForm());

    expect(endRefusedSession).toHaveBeenCalledWith('/account/security');
  });

  it('shows the error of the form when the API does not answer', async () => {
    await signedIn();
    fake.setState('offline');

    const state = await changePasswordAction(
      INITIAL_CHANGE_PASSWORD_STATE,
      passwordForm(),
    );

    expect(state).toEqual({
      values: {},
      formError: 'Algo deu errado. Tente de novo.',
    });
  });
});
