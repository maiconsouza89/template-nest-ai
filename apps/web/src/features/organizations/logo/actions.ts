'use server';

import { redirect } from 'next/navigation';
import {
  IMAGE_PROBLEMS,
  type ImageUploadState,
} from '@/components/image-upload/image-kind';
import { problemMessage } from '@/lib/api/problems';
import { logoRemovedPath, logoSavedPath } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationPath } from '../organization';
import {
  ORGANIZATION_PROBLEMS,
  redirectIfForbidden,
  redirectToArea,
} from '../organization-problems';
import { removeLogo } from './remove-logo.api';
import { uploadLogo } from './upload-logo.api';

// The codes of an upload: of the image, and of the organization.
const UPLOAD_PROBLEMS = { ...ORGANIZATION_PROBLEMS, ...IMAGE_PROBLEMS };

/**
 * Makes the `image` of the dialog of the crop the logo of the organization
 * of `organizationId`, bound by the page, and shows its tab General again
 * with the new logo, in its block, its header and the switcher of the
 * sidebar, and the notice. A refusal stays in the dialog; a `forbidden`,
 * a role that changed, shows the area again with the refusal. The crop of
 * the browser is not the guarantee: the API checks the file.
 */
export async function uploadLogoAction(
  organizationId: string,
  _previous: ImageUploadState,
  formData: FormData,
): Promise<ImageUploadState> {
  const image = formData.get('image');
  if (!(image instanceof Blob)) {
    return { error: IMAGE_PROBLEMS.invalid_image };
  }
  const page = organizationPath(organizationId);
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await uploadLogo(api, organizationId, image);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirectToArea(logoSavedPath(organizationId));
  redirectIfForbidden(organizationId, answer.problem);
  return { error: problemMessage(answer.problem, UPLOAD_PROBLEMS) };
}

/**
 * Takes the logo of the organization of `organizationId` away, with no
 * confirmation, and shows its tab General again with the initials and the
 * notice. A refusal shows in the block; a `forbidden`, as the upload.
 */
export async function removeLogoAction(
  organizationId: string,
): Promise<ImageUploadState> {
  const page = organizationPath(organizationId);
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await removeLogo(api, organizationId);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirectToArea(logoRemovedPath(organizationId));
  redirectIfForbidden(organizationId, answer.problem);
  return { error: problemMessage(answer.problem, ORGANIZATION_PROBLEMS) };
}
