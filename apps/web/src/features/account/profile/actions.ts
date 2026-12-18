'use server';

import { redirect } from 'next/navigation';
import type { ImageUploadState } from '@/components/image-upload/image-kind';
import { problemFieldErrors, problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { refusedMessages } from '@/lib/form/form-state';
import {
  accountTabPath,
  PHOTO_REMOVED_PATH,
  PHOTO_SAVED_PATH,
  PROFILE_SAVED_PATH,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { redirectToAccount } from '../redirect-to-account';
import {
  PROFILE_FIELDS,
  PROFILE_MESSAGES,
  type ProfileFormState,
} from './profile-form-state';
import { removePhoto } from './remove-photo.api';
import { renameAccount } from './rename-account.api';
import { uploadPhoto } from './upload-photo.api';

/**
 * Saves the name of the account, and shows the tab Profile again with the
 * new name, in its header and in the account menu, and the notice that it
 * was saved. A name of spaces alone is empty: once filled, the name does
 * not go back to empty.
 */
export async function saveProfileAction(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const name = textOf(formData, 'name');
  const values = { name };
  // Only what stops a call that cannot work: the rules are of the API.
  if (name.trim() === '') {
    return { values, fieldErrors: { name: PROFILE_MESSAGES.name.missing } };
  }

  const page = accountTabPath('profile');
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await renameAccount(api, name);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  if (!answer.ok) {
    const fieldErrors = problemFieldErrors(
      answer.problem,
      refusedMessages(PROFILE_MESSAGES),
      PROFILE_FIELDS,
    );
    return fieldErrors
      ? { values, fieldErrors }
      : { values, formError: problemMessage(answer.problem) };
  }
  redirectToAccount(PROFILE_SAVED_PATH);
}

// What the dialog of the photo tells of a refusal of the API, by its code;
// the 429 and the rest, as every form.
const PHOTO_MESSAGES = {
  invalid_image: 'Use uma imagem JPEG, PNG ou WebP.',
  storage_unavailable:
    'Não foi possível salvar a imagem agora. Tente de novo em instantes.',
};

/**
 * Makes the `image` of the dialog of the crop the photo of the account,
 * and shows the tab Profile again with the new photo, in its block, its
 * header and the account menu, and the notice. A refusal stays in the
 * dialog. The crop of the browser is not the guarantee: the API checks the
 * file.
 */
export async function uploadPhotoAction(
  _previous: ImageUploadState,
  formData: FormData,
): Promise<ImageUploadState> {
  const image = formData.get('image');
  if (!(image instanceof Blob)) {
    return { error: PHOTO_MESSAGES.invalid_image };
  }
  const page = accountTabPath('profile');
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await uploadPhoto(api, image);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirectToAccount(PHOTO_SAVED_PATH);
  return { error: problemMessage(answer.problem, PHOTO_MESSAGES) };
}

/**
 * Takes the photo of the account away, with no confirmation, and shows the
 * tab Profile again with the initials and the notice. A refusal shows in
 * the block.
 */
export async function removePhotoAction(): Promise<ImageUploadState> {
  const page = accountTabPath('profile');
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await removePhoto(api);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirectToAccount(PHOTO_REMOVED_PATH);
  return { error: problemMessage(answer.problem) };
}
