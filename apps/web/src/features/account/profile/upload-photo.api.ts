import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import { imageBody } from '@/lib/api/image-body';
import type { components } from '@/lib/api/schema';
import { STORAGE_CALL_TIMEOUT_MS } from '@/lib/api/storage-timeout';

type Account = components['schemas']['UserResponse'];

/**
 * Makes `image` the photo of the account of `api`: the account, with the
 * new `photoUrl`. A 422 `invalid_image` for a file the API refuses, a 503
 * `storage_unavailable` with the bucket down, a 429 past the limit of
 * uploads, a 403 `email_unverified` for an account not verified, a 401 for
 * a session it refused.
 */
export const uploadPhoto = (
  api: ApiClient,
  image: Blob,
): Promise<ApiAnswer<Account>> =>
  answerOf(
    api.PUT('/api/v1/users/me/photo', {
      ...imageBody(image),
      signal: AbortSignal.timeout(STORAGE_CALL_TIMEOUT_MS),
    }),
  );
