'use server';

import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { problemMessage } from '@/lib/api/problems';
import { getRequestApi } from '@/lib/api/request-api';
import { textOf } from '@/lib/form/form-data';
import {
  EMAIL_VERIFIED_ACCOUNT_PATH,
  gettingStartedPath,
} from '@/lib/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { DEFAULT_NEXT, loginPath } from '@/lib/session/safe-next';
import {
  isRefusedLinkToken,
  LINK_REQUEST_PROBLEMS,
} from '../link-request-problems';
import type {
  ResendVerificationState,
  VerifyEmailState,
} from './email-verification-state';
import { confirmEmail } from './confirm-email.api';
import { readEmailVerified } from './read-email-verified.api';
import { requestEmailVerification } from './request-email-verification.api';

/**
 * Whether the email of the account of the session is verified, asked to the
 * API now: not the answer a render keeps. `null` without a session the API
 * takes. Never throws nor redirects.
 */
async function isSessionEmailVerified(): Promise<boolean | null> {
  const api = await getAuthenticatedApi();
  return api && readEmailVerified(api);
}

/**
 * Where the account of the session goes once its email is confirmed: the
 * getting started, when it is the owner of the active organization; else
 * the account, which tells it.
 */
async function afterEmailVerifiedPath(): Promise<Route> {
  const active = await readActiveOrganization();
  return active.status === 'active' && active.organization.role === 'owner'
    ? gettingStartedPath('organization')
    : EMAIL_VERIFIED_ACCOUNT_PATH;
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

  const answer = await confirmEmail(await getRequestApi(), token);
  if (!answer.ok) {
    return isRefusedLinkToken(
      answer.problem,
      'invalid_email_verification_token',
    )
      ? invalid
      : { status: 'failed', message: problemMessage(answer.problem) };
  }
  // The link was of the account of the session: the page it goes to tells
  // the rest.
  if (wasVerified === false && (await isSessionEmailVerified())) {
    redirect(await afterEmailVerifiedPath());
  }
  return { status: 'verified', signedIn: wasVerified !== null };
}

/**
 * Asks the API for another verification link, to the email of the account
 * of the session. The links sent before stop working.
 */
export async function resendEmailVerification(): Promise<ResendVerificationState> {
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(DEFAULT_NEXT));

  const answer = await requestEmailVerification(api);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(DEFAULT_NEXT);
  return answer.ok
    ? { status: 'sent' }
    : {
        status: 'failed',
        message: problemMessage(answer.problem, LINK_REQUEST_PROBLEMS),
      };
}
