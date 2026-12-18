/**
 * What the image of a block is: `photo`, of an account, in a round frame,
 * the image covering it; `logo`, of an organization, in a square frame,
 * the image fitting whole in it.
 */
export type ImageKind = 'photo' | 'logo';

/**
 * What the action of a block gives back to it: why the image was not saved
 * or removed, if it was not. A success redirects instead.
 */
export interface ImageUploadState {
  error?: string;
}

/** A Server Action of a block: the upload, with the field `image`, or the removal. */
export type ImageUploadAction = (
  previous: ImageUploadState,
  formData: FormData,
) => Promise<ImageUploadState>;

export const INITIAL_IMAGE_UPLOAD_STATE: ImageUploadState = {};
