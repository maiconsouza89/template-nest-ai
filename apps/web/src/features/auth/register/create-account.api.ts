import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { operations } from '@/lib/api/schema';

// The sign-up only answers after the API tried to send the email, which a
// slow SMTP server holds for more than 15 s. Giving up before that would
// show an error for an account that was created.
const TIMEOUT_MS = 30_000;

/** The body of `POST /auth/register`, of one form or the other. */
export type SignUpBody =
  operations['AuthController_register_api_v1']['requestBody']['content']['application/json'];

/**
 * Asks the API for an account: with an organization of its own, or from the
 * token of an invitation, as a member of its organization.
 */
export const createAccount = (api: ApiClient, body: SignUpBody) =>
  answerOf(
    api.POST('/api/v1/auth/register', {
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
