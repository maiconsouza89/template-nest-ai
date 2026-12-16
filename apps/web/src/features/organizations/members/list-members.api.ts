import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Member } from '../organization';

const TIMEOUT_MS = 5_000;

// The members of a page.
const PAGE_SIZE = 20;

/** A page of members, and the cursor of the next one: `null` on the last. */
export interface MemberPage {
  items: Member[];
  nextCursor: string | null;
}

/** Which members a page has: the ones of `q`, after `cursor`. */
export interface MemberPageQuery {
  /** A part of the email; without it, every member. */
  q?: string;
  /** The `nextCursor` of the page before; without it, the first page. */
  cursor?: string;
}

/**
 * A page of the members of the organization of `organizationId` with `q`
 * in the email, in the order they joined: the first, or the one after
 * `cursor`.
 */
export const listMembers = (
  api: ApiClient,
  organizationId: string,
  { q, cursor }: MemberPageQuery = {},
): Promise<ApiAnswer<MemberPage>> =>
  answerOf(
    api.GET('/api/v1/organizations/{organizationId}/members', {
      params: {
        path: { organizationId },
        query: { limit: PAGE_SIZE, q, cursor },
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
