import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import { imageBody } from '@/lib/api/image-body';
import type { components } from '@/lib/api/schema';

type Account = components['schemas']['UserResponse'];

// The API waits on the bucket: longer than the other calls.
const TIMEOUT_MS = 15_000;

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
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
