import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import { imageBody } from '@/lib/api/image-body';
import { STORAGE_CALL_TIMEOUT_MS } from '@/lib/api/storage-timeout';
import type { Organization } from '../organization';

/**
 * Makes `image` the logo of the organization of `organizationId`: the
 * organization, with the new `logoUrl` and the role in it of the account of
 * `api`. A 422 `invalid_image` for a file the API refuses, a 503
 * `storage_unavailable` with the bucket down, a 429 past the limit of
 * uploads, a 403 `email_unverified` or `forbidden`, a 404 when the account
 * is not a member of it, a 401 for a session it refused.
 */
export const uploadLogo = (
  api: ApiClient,
  organizationId: string,
  image: Blob,
): Promise<ApiAnswer<Organization>> =>
  answerOf(
    api.PUT('/api/v1/organizations/{organizationId}/logo', {
      params: { path: { organizationId } },
      ...imageBody(image),
      signal: AbortSignal.timeout(STORAGE_CALL_TIMEOUT_MS),
    }),
  );
