import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { PROFILE_SAVED_PATH } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { useFakeApi } from '../../../../test/unit-api';
import { saveProfileAction } from './actions';
import { initialProfileState } from './profile-form-state';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

const profileForm = (name: string) => {
  const form = new FormData();
  form.set('name', name);
  return form;
};

describe('saveProfileAction', () => {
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
  });

  it('renders the area again and goes to the tab Profile with the notice', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn('ana@example.com')),
    );

    await expect(
      saveProfileAction(initialProfileState(''), profileForm('Ana Souza')),
    ).rejects.toBe(REDIRECTED);

    expect(refresh).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(PROFILE_SAVED_PATH);
  });

  it.each([
    ['empty', ''],
    ['of spaces alone', '   '],
  ])(
    'asks for the name, without calling the API, for one %s',
    async (_, name) => {
      const state = await saveProfileAction(
        initialProfileState('Ana'),
        profileForm(name),
      );

      expect(state).toEqual({
        values: { name },
        fieldErrors: { name: 'Informe o seu nome' },
      });
      expect(getAuthenticatedApi).not.toHaveBeenCalled();
    },
  );

  it('shows the refusal of the API on the field', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn('ana@example.com')),
    );
    const name = 'a'.repeat(101);

    const state = await saveProfileAction(
      initialProfileState(''),
      profileForm(name),
    );

    expect(state).toEqual({
      values: { name },
      fieldErrors: { name: 'Use um nome de 1 a 100 caracteres' },
    });
  });

  it('ends a session the API refused, back to the tab Profile', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

    await saveProfileAction(initialProfileState(''), profileForm('Ana'));

    expect(endRefusedSession).toHaveBeenCalledWith('/account');
  });

  it('shows the error of the form when the API does not answer', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn('ana@example.com')),
    );
    fake.setState('offline');

    const state = await saveProfileAction(
      initialProfileState(''),
      profileForm('Ana'),
    );

    expect(state).toEqual({
      values: { name: 'Ana' },
      formError: 'Algo deu errado. Tente de novo.',
    });
  });
});
