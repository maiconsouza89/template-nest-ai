import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import { problemMessage } from '@/lib/api/problems';
import type { InvitationPreview } from './invitation';

/** What the API says of the invitation of a link. */
export type InvitationPreviewResult =
  | { status: 'pending'; preview: InvitationPreview }
  /**
   * Unknown, expired, cancelled, replaced or used, which the API does not
   * tell apart, or not a token at all.
   */
  | { status: 'invalid' }
  /** The limit of the API by IP: `message` asks to wait. */
  | { status: 'limited'; message: string }
  /**
   * The API did not answer, answered a 5xx, or another answer the page does
   * not tell: trying again later may work.
   */
  | { status: 'unavailable' };

const TIMEOUT_MS = 5_000;

/**
 * What the invitation of `token` is, asked to the API without spending it.
 * Anonymous, whatever the session: `api` sends no session cookie, and the API
 * limits it by IP.
 */
export async function previewInvitation(
  api: ApiClient,
  token: string,
): Promise<InvitationPreviewResult> {
  if (token === '') return { status: 'invalid' };
  const answer = await answerOf(
    api.POST('/api/v1/organizations/invitations/preview', {
      body: { token },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  if (answer.ok) return { status: 'pending', preview: answer.data };
  switch (answer.status) {
    // 422 for a token it does not take, 400 for a text that is not one.
    case 422:
    case 400:
      return { status: 'invalid' };
    case 429:
      return { status: 'limited', message: problemMessage(answer.problem) };
    default:
      return { status: 'unavailable' };
  }
}
