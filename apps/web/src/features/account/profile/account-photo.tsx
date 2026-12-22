import { PersonAvatar } from '@/components/identity/person-avatar';
import { ImageUploadBlock } from '@/components/image-upload/image-upload-block';
import type { CurrentUser } from '@/lib/session/current-user';
import { removePhotoAction, uploadPhotoAction } from './actions';

const LABELS = {
  send: 'Enviar foto',
  edit: 'Alterar foto',
  change: 'Trocar foto',
  cropTitle: 'Recortar a foto',
  saveErrorTitle: 'Não foi possível salvar a foto',
};

/**
 * The block of the photo of the account, in the header of the tab Profile:
 * an account with its email still to be verified sees no button, and, in
 * the line under its name, the notice that it must verify it first.
 */
export function AccountPhoto({ user }: { user: CurrentUser }) {
  return (
    <ImageUploadBlock
      kind="photo"
      avatar={<PersonAvatar person={user} size="xl" />}
      imageUrl={user.photoUrl}
      labels={LABELS}
      upload={uploadPhotoAction}
      remove={removePhotoAction}
      editable={user.emailVerified}
      notice="Verifique o seu email para enviar uma foto"
    />
  );
}
