'use server';

import { redirect } from 'next/navigation';
import { type Problem, problemMessage } from '@/lib/api/problems';
import { getRequestApi } from '@/lib/api/request-api';
import { textOf } from '@/lib/form/form-data';
import { EMAIL_VERIFIED_ACCOUNT_PATH } from '@/lib/navigation';
import {
  getAuthenticatedApi,
  redirectRefusedSession,
} from '@/lib/session/current-user';
import { renewSession } from '@/lib/session/renew-session';
import { DEFAULT_NEXT, loginPath } from '@/lib/session/safe-next';
import {
  isRefusedLinkToken,
  LINK_REQUEST_PROBLEMS,
} from '../link-request-problems';
import type {
  ResendVerificationState,
  VerifyEmailState,
} from './email-verification-state';

const TIMEOUT_MS = 10_000;

/**
 * Whether the email of the account of the session is verified, asked to the
 * API now: not the answer a render keeps. `null` without a session the API
 * takes. Renews a session that is due, and never throws nor redirects.
 */
async function isSessionEmailVerified(): Promise<boolean | null> {
  try {
    const session = await renewSession();
    if (!session) return null;
    const api = await getRequestApi(session.accessToken);
    const { data } = await api.GET('/api/v1/users/me', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return data?.emailVerified ?? null;
  } catch {
    return null;
  }
}

/**
 * Confirms the email of the account of the token of the link. Only from the
 * click of a button: opening the page of the link changes nothing, so a
 * prefetch or a link scanner does not spend the token.
 *
 * The link may be of another account than the one of the session: what the
 * page tells comes from what the API says of the session, before and after.
 */
export async function verifyEmail(
  _previous: VerifyEmailState,
  formData: FormData,
): Promise<VerifyEmailState> {
  const wasVerified = await isSessionEmailVerified();
  const invalid: VerifyEmailState = {
    status: 'invalid',
    account:
      wasVerified === null ? 'none' : wasVerified ? 'verified' : 'unverified',
  };
  const token = textOf(formData, 'token');
  // A link with no token, which the API would answer with a 400.
  if (token === '') return invalid;

  let answer;
  try {
    const api = await getRequestApi();
    answer = await api.POST('/api/v1/auth/email/verify', {
      body: { token },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The API did not answer.
    return { status: 'failed', message: problemMessage(undefined) };
  }
  if (!answer.data) {
    return isRefusedLinkToken(answer.error, 'invalid_email_verification_token')
      ? invalid
      : { status: 'failed', message: problemMessage(answer.error) };
  }
  // The link was of the account of the session: its page tells the rest.
  if (wasVerified === false && (await isSessionEmailVerified())) {
    redirect(EMAIL_VERIFIED_ACCOUNT_PATH);
  }
  return { status: 'verified', signedIn: wasVerified !== null };
}

/**
 * Asks the API for another verification link, to the email of the account
 * of the session. The links sent before stop working.
 */
export async function resendEmailVerification(): Promise<ResendVerificationState> {
  const failed = (problem?: Problem): ResendVerificationState => ({
    status: 'failed',
    message: problemMessage(problem, LINK_REQUEST_PROBLEMS),
  });

  try {
    // Renewed here: the redirect of a page to renew would lose the click.
    await renewSession();
  } catch {
    // The API did not answer.
    return failed();
  }
  const api = await getAuthenticatedApi(DEFAULT_NEXT);
  if (!api) redirect(loginPath(DEFAULT_NEXT));

  let answer;
  try {
    answer = await api.POST('/api/v1/auth/email/verification', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return failed();
  }
  // The call itself is the real check of the session.
  if (answer.response.status === 401) {
    await redirectRefusedSession(DEFAULT_NEXT);
  }
  return answer.response.ok ? { status: 'sent' } : failed(answer.error);
}
