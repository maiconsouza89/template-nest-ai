import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

const TIMEOUT_MS = 5_000;

/**
 * What deleting the account would do to its organizations: the ones it is
 * the only owner of, with other members, which block it, and the ones it is
 * the only member of, which go with it.
 */
export type DeletionPreview =
  components['schemas']['AccountDeletionPreviewResponse'];

/** An organization of the preview: its id and its name. */
export type PreviewOrganization =
  DeletionPreview['organizationsToDelete'][number];

/**
 * What deleting the account of `api` would do to its organizations. A 401
 * for a session it refused.
 */
export const readDeletionPreview = (
  api: ApiClient,
): Promise<ApiAnswer<DeletionPreview>> =>
  answerOf(
    api.GET('/api/v1/users/me/deletion', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
