'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import type { ApiClient } from '@/lib/api/client';
import {
  type Problem,
  problemCode,
  problemFieldErrors,
  problemMessage,
} from '@/lib/api/problems';
import { getRequestApi } from '@/lib/api/request-api';
import { renewSession } from '@/lib/session/renew-session';
import { revokeSession } from '@/lib/session/revoke-session';
import {
  getAuthenticatedApi,
  redirectRefusedSession,
} from '@/lib/session/current-user';
import { DEFAULT_NEXT, loginPath, safeNext } from '@/lib/session/safe-next';
import { createSession, deleteSession } from '@/lib/session/session';
import type {
  ResendVerificationState,
  VerifyEmailState,
} from './email-verification-state';
import { issueFieldErrors, refusedMessages, textOf } from './form-state';
import {
  LOGIN_FIELDS,
  LOGIN_MESSAGES,
  type LoginFormState,
} from './login-form-state';
import { EMAIL_VERIFIED_ACCOUNT_PATH, REGISTERED_LOGIN_PATH } from './notices';
import {
  LOGIN_PROBLEMS,
  REGISTER_PROBLEMS,
  RESEND_VERIFICATION_PROBLEMS,
} from './problem-messages';
import {
  REGISTER_FIELDS,
  REGISTER_MESSAGES,
  type RegisterFormState,
} from './register-form-state';

// The API is slow on purpose where it hashes a password.
const TIMEOUT_MS = 10_000;

// The sign-up only answers after the API tried to send the email, which a
// slow SMTP server holds for more than 15 s. Giving up before that would
// show an error for an account that was created.
const REGISTER_TIMEOUT_MS = 30_000;

type Credentials = z.infer<typeof loginSchema>;

// Only the shape, and what stops a call that cannot work: the rules of the
// fields are the ones of the API, which answers a 400 by field.
const loginSchema = z.object({
  email: z
    .string(LOGIN_MESSAGES.email.missing)
    .trim()
    .min(1, LOGIN_MESSAGES.email.missing)
    .pipe(z.email(LOGIN_MESSAGES.email.invalid)),
  password: z
    .string(LOGIN_MESSAGES.password.missing)
    .min(1, LOGIN_MESSAGES.password.missing),
});

// The same: a short password or a name of spaces goes to the API, whose 400
// becomes the error of the field.
const registerSchema = z.object({
  email: z
    .string(REGISTER_MESSAGES.email.missing)
    .trim()
    .min(1, REGISTER_MESSAGES.email.missing)
    .pipe(z.email(REGISTER_MESSAGES.email.invalid)),
  password: z
    .string(REGISTER_MESSAGES.password.missing)
    .min(1, REGISTER_MESSAGES.password.missing),
  organizationName: z
    .string(REGISTER_MESSAGES.organizationName.missing)
    .min(1, REGISTER_MESSAGES.organizationName.missing),
});

/** Asks the API for the tokens of `credentials`. Throws without an answer. */
const requestTokens = (api: ApiClient, credentials: Credentials) =>
  api.POST('/api/v1/auth/login', {
    body: credentials,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

/**
 * Signs in: checks the form, asks the API for the tokens, revokes the
 * session the browser already had, writes the cookie and goes to `next`.
 */
export async function login(
  _previous: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const values = { email: textOf(formData, 'email') };

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      values,
      fieldErrors: issueFieldErrors(parsed.error.issues, LOGIN_FIELDS),
    };
  }

  let answer;
  try {
    answer = await requestTokens(await getRequestApi(), parsed.data);
  } catch {
    // The API did not answer.
    return { values, formError: problemMessage(undefined) };
  }
  const { data: tokens, error } = answer;
  if (!tokens) {
    const fieldErrors = problemFieldErrors(
      error,
      refusedMessages(LOGIN_MESSAGES),
      LOGIN_FIELDS,
    );
    return fieldErrors
      ? { values, fieldErrors }
      : { values, formError: problemMessage(error, LOGIN_PROBLEMS) };
  }

  // Against session fixation: the session the browser had ends here, and
  // the cookie written below is always a new one. Only now: a login the API
  // refused leaves that session as it was.
  await revokeSession();
  await createSession(tokens);
  redirect(safeNext(formData.get('next') ?? (await nextOfReferer())));
}

/**
 * Signs up: checks the form, asks the API for the account and signs in with
 * the same credentials, as `login` does. When only the sign-in fails, goes
 * to the login, which tells the account was created.
 */
export async function register(
  _previous: RegisterFormState,
  formData: FormData,
): Promise<RegisterFormState> {
  const values = {
    email: textOf(formData, 'email'),
    organizationName: textOf(formData, 'organizationName'),
  };

  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      values,
      fieldErrors: issueFieldErrors(parsed.error.issues, REGISTER_FIELDS),
    };
  }

  let api;
  let answer;
  try {
    api = await getRequestApi();
    answer = await api.POST('/api/v1/auth/register', {
      body: parsed.data,
      signal: AbortSignal.timeout(REGISTER_TIMEOUT_MS),
    });
  } catch {
    // The API did not answer.
    return { values, formError: problemMessage(undefined) };
  }
  if (!answer.data) {
    const { error } = answer;
    const fieldErrors = problemFieldErrors(
      error,
      refusedMessages(REGISTER_MESSAGES),
      REGISTER_FIELDS,
    );
    if (fieldErrors) return { values, fieldErrors };
    return {
      values,
      formError: problemMessage(error, REGISTER_PROBLEMS),
      emailTaken: problemCode(error) === 'email_already_registered',
    };
  }

  // The account exists from here on: whatever the sign-in answers, the
  // session the browser had ends, against session fixation.
  const { email, password } = parsed.data;
  const tokens = await requestTokens(api, { email, password }).then(
    ({ data }) => data,
    () => undefined,
  );
  await revokeSession();
  if (!tokens) {
    // The limit of the login, or the API went down in between.
    await deleteSession();
    redirect(REGISTERED_LOGIN_PATH);
  }
  await createSession(tokens);
  redirect(DEFAULT_NEXT);
}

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
    // A token the API does not take, or a text that is not one: the link
    // is of no use.
    const code = problemCode(answer.error);
    return code === 'invalid_email_verification_token' ||
      code === 'validation_error'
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
    message: problemMessage(problem, RESEND_VERIFICATION_PROBLEMS),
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

/**
 * The `next` of the login page the form was posted from. Without
 * JavaScript, the form does not carry it: the field that does is rendered
 * in the browser.
 */
async function nextOfReferer(): Promise<string | null> {
  const referer = (await headers()).get('referer');
  return URL.parse(referer ?? '')?.searchParams.get('next') ?? null;
}

/**
 * Signs out: revokes the session in the API and drops the cookie, whatever
 * the API answers, then goes to the home page.
 */
export async function logout(): Promise<never> {
  await revokeSession();
  await deleteSession();
  redirect('/');
}

/**
 * Renews the session when its access token is due, for the header of a page
 * that does not redirect to `/session/refresh`. Never throws: with the API
 * down, the header stays as it was rendered.
 */
export async function renew(): Promise<void> {
  try {
    await renewSession();
  } catch {
    // The API did not answer: the next page or action tries again.
  }
}
