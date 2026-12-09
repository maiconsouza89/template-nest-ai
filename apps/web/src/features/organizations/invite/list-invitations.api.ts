import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Invitation } from '../organization';

const TIMEOUT_MS = 5_000;

// The invitations of a page.
const PAGE_SIZE = 20;

/** A page of invitations, and the cursor of the next one: `null` on the last. */
export interface InvitationPage {
  items: Invitation[];
  nextCursor: string | null;
}

/**
 * A page of the pending invitations of the organization of
 * `organizationId`, in the order of their ids: the first, or the one after
 * `cursor`. Only an owner or an admin reads them: 403 for a member.
 */
export const listInvitations = (
  api: ApiClient,
  organizationId: string,
  cursor?: string,
): Promise<ApiAnswer<InvitationPage>> =>
  answerOf(
    api.GET('/api/v1/organizations/{organizationId}/invitations', {
      params: {
        path: { organizationId },
        query: { limit: PAGE_SIZE, cursor },
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
