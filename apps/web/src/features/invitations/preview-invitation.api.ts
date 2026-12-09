import 'server-only';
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
  | { status: 'limited'; message: string };

const TIMEOUT_MS = 5_000;

/**
 * What the invitation of `token` is, asked to the API without spending it.
 * Anonymous, whatever the session: `api` sends no session cookie, and the API
 * limits it by IP. Throws when the API does not answer or answers another
 * error.
 */
export async function previewInvitation(
  api: ApiClient,
  token: string,
): Promise<InvitationPreviewResult> {
  if (token === '') return { status: 'invalid' };
  const { data, error, response } = await api.POST(
    '/api/v1/organizations/invitations/preview',
    { body: { token }, signal: AbortSignal.timeout(TIMEOUT_MS) },
  );
  if (data) return { status: 'pending', preview: data };
  // 422 for a token it does not take, 400 for a text that is not one.
  if (response.status === 422 || response.status === 400) {
    return { status: 'invalid' };
  }
  if (response.status === 429) {
    return { status: 'limited', message: problemMessage(error) };
  }
  throw new Error(
    `POST /organizations/invitations/preview answered ${response.status}.`,
  );
}
