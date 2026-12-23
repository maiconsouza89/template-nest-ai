import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { PHOTO_REMOVED_PATH, PHOTO_SAVED_PATH } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { useFakeApi } from '../../../../test/unit-api';
import { removePhotoAction, uploadPhotoAction } from './actions';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

const imageForm = () => {
  const form = new FormData();
  form.set('image', new Blob([new Uint8Array([1])], { type: 'image/webp' }));
  return form;
};

describe('the actions of the photo', () => {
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

  describe('uploadPhotoAction', () => {
    it('renders the area again and goes to the tab Profile with the notice', async () => {
      await expect(uploadPhotoAction({}, imageForm())).rejects.toBe(REDIRECTED);

      expect(refresh).toHaveBeenCalled();
      expect(redirect).toHaveBeenCalledWith(PHOTO_SAVED_PATH);
    });

    it.each([
      ['CA-35', 422, 'Use uma imagem JPEG, PNG ou WebP.'],
      [
        'CA-36',
        503,
        'Não foi possível salvar a imagem agora. Tente de novo em instantes.',
      ],
    ])(
      '%s: tells the %i of the API in the dialog',
      async (_, status, error) => {
        await fake.drive('POST', '/__uploads/next', { status });

        expect(await uploadPhotoAction({}, imageForm())).toEqual({ error });
        expect(redirect).not.toHaveBeenCalled();
      },
    );

    it('refuses a form without the image, without calling the API', async () => {
      expect(await uploadPhotoAction({}, new FormData())).toEqual({
        error: 'Use uma imagem JPEG, PNG ou WebP.',
      });
      expect(getAuthenticatedApi).not.toHaveBeenCalled();
    });

    it('ends a session the API refused, back to the tab Profile', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await uploadPhotoAction({}, imageForm());

      expect(endRefusedSession).toHaveBeenCalledWith('/account');
    });

    it('tells the error of every form when the API does not answer', async () => {
      fake.setState('offline');

      expect(await uploadPhotoAction({}, imageForm())).toEqual({
        error: 'Algo deu errado. Tente de novo.',
      });
    });
  });

  describe('removePhotoAction', () => {
    it('renders the area again and goes to the tab Profile with the notice', async () => {
      await expect(removePhotoAction()).rejects.toBe(REDIRECTED);

      expect(refresh).toHaveBeenCalled();
      expect(redirect).toHaveBeenCalledWith(PHOTO_REMOVED_PATH);
    });

    it('ends a session the API refused, back to the tab Profile', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await removePhotoAction();

      expect(endRefusedSession).toHaveBeenCalledWith('/account');
    });

    it('tells the error of every form when the API does not answer', async () => {
      fake.setState('offline');

      expect(await removePhotoAction()).toEqual({
        error: 'Algo deu errado. Tente de novo.',
      });
    });
  });
});
