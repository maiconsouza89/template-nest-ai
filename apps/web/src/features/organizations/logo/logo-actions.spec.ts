import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  actionRefusedPath,
  logoRemovedPath,
  logoSavedPath,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { removeLogoAction, uploadLogoAction } from './actions';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ACME = FAKE_ORGANIZATION.id;
const BIA = 'bia@example.com';

const imageForm = () => {
  const form = new FormData();
  form.set('image', new Blob([new Uint8Array([1])], { type: 'image/webp' }));
  return form;
};

describe('the actions of the logo', () => {
  const fake = useFakeApi();

  beforeEach(async () => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(refresh).mockClear();
    vi.mocked(endRefusedSession).mockReset();
    vi.mocked(getAuthenticatedApi)
      .mockReset()
      .mockResolvedValue(fake.client(await fake.signIn('ana@example.com')));
  });

  describe('uploadLogoAction', () => {
    it('renders the area again and goes to the tab General with the notice', async () => {
      await expect(uploadLogoAction(ACME, {}, imageForm())).rejects.toBe(
        REDIRECTED,
      );

      expect(refresh).toHaveBeenCalled();
      expect(redirect).toHaveBeenCalledWith(logoSavedPath(ACME));
      expect(logoSavedPath(ACME)).toBe(
        `/organizations/${ACME}?notice=logo-saved`,
      );
    });

    it.each([
      [422, 'Use uma imagem JPEG, PNG ou WebP.'],
      [
        503,
        'Não foi possível salvar a imagem agora. Tente de novo em instantes.',
      ],
    ])('tells the %i of the API in the dialog', async (status, error) => {
      await fake.drive('POST', '/__uploads/next', { status });

      expect(await uploadLogoAction(ACME, {}, imageForm())).toEqual({ error });
      expect(redirect).not.toHaveBeenCalled();
    });

    it('refuses a form without the image, without calling the API', async () => {
      expect(await uploadLogoAction(ACME, {}, new FormData())).toEqual({
        error: 'Use uma imagem JPEG, PNG ou WebP.',
      });
      expect(getAuthenticatedApi).not.toHaveBeenCalled();
    });

    it('shows the area again with the refusal, when the role no longer may', async () => {
      await fake.addMember(BIA, 'member');
      vi.mocked(getAuthenticatedApi).mockResolvedValue(
        fake.client(await fake.signIn(BIA)),
      );

      await expect(uploadLogoAction(ACME, {}, imageForm())).rejects.toBe(
        REDIRECTED,
      );

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'general', 'forbidden'),
      );
    });

    it('tells an account not verified in the dialog', async () => {
      await fake.drive('POST', '/__auth/unverify', {
        email: 'ana@example.com',
      });
      vi.mocked(getAuthenticatedApi).mockResolvedValue(
        fake.client(await fake.signIn('ana@example.com')),
      );

      expect(await uploadLogoAction(ACME, {}, imageForm())).toEqual({
        error: 'Confirme seu email para mudar a organização.',
      });
    });

    it('ends a session the API refused, back to the tab General', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await uploadLogoAction(ACME, {}, imageForm());

      expect(endRefusedSession).toHaveBeenCalledWith(`/organizations/${ACME}`);
    });

    it('tells the error of every form when the API does not answer', async () => {
      fake.setState('offline');

      expect(await uploadLogoAction(ACME, {}, imageForm())).toEqual({
        error: 'Algo deu errado. Tente de novo.',
      });
    });
  });

  describe('removeLogoAction', () => {
    it('renders the area again and goes to the tab General with the notice', async () => {
      await expect(removeLogoAction(ACME)).rejects.toBe(REDIRECTED);

      expect(refresh).toHaveBeenCalled();
      expect(redirect).toHaveBeenCalledWith(logoRemovedPath(ACME));
      expect(logoRemovedPath(ACME)).toBe(
        `/organizations/${ACME}?notice=logo-removed`,
      );
    });

    it('shows the area again with the refusal, when the role no longer may', async () => {
      await fake.addMember(BIA, 'member');
      vi.mocked(getAuthenticatedApi).mockResolvedValue(
        fake.client(await fake.signIn(BIA)),
      );

      await expect(removeLogoAction(ACME)).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(
        actionRefusedPath(ACME, 'general', 'forbidden'),
      );
    });

    it('ends a session the API refused, back to the tab General', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await removeLogoAction(ACME);

      expect(endRefusedSession).toHaveBeenCalledWith(`/organizations/${ACME}`);
    });

    it('tells the error of every form when the API does not answer', async () => {
      fake.setState('offline');

      expect(await removeLogoAction(ACME)).toEqual({
        error: 'Algo deu errado. Tente de novo.',
      });
    });
  });
});
