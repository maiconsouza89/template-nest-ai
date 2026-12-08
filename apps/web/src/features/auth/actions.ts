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
import { textOf } from '@/lib/form/form-data';
import { issueFieldErrors, refusedMessages } from '@/lib/form/form-state';
import {
  EMAIL_VERIFIED_ACCOUNT_PATH,
  invitationAcceptedPath,
  PASSWORD_RESET_LOGIN_PATH,
  REGISTERED_LOGIN_PATH,
} from '@/lib/navigation';
import {
  getAuthenticatedApi,
  redirectRefusedSession,
} from '@/lib/session/current-user';
import { renewSession } from '@/lib/session/renew-session';
import type { TokenPair } from '@/lib/session/renewal';
import { revokeSession, signOut } from '@/lib/session/revoke-session';
import { DEFAULT_NEXT, loginPath, safeNext } from '@/lib/session/safe-next';
import { createSession, deleteSession } from '@/lib/session/session';
import { EMAIL_MESSAGES } from './account-fields';
import type {
  ResendVerificationState,
  VerifyEmailState,
} from './email-verification-state';
import {
  LOGIN_FIELDS,
  LOGIN_MESSAGES,
  type LoginFormState,
} from './login-form-state';
import {
  FORGOT_PASSWORD_FIELDS,
  FORGOT_PASSWORD_MESSAGES,
  type ForgotPasswordFormState,
  RESET_PASSWORD_FIELDS,
  RESET_PASSWORD_MESSAGES,
  type ResetPasswordFormState,
} from './password-reset-form-state';
import {
  INVITATION_REGISTER_PROBLEMS,
  LINK_REQUEST_PROBLEMS,
  LOGIN_PROBLEMS,
  REGISTER_PROBLEMS,
} from './problem-messages';
import {
  INVITATION_REGISTER_FIELDS,
  type InvitationRegisterFormState,
  REGISTER_FIELDS,
  REGISTER_MESSAGES,
  type RegisterField,
  type RegisterFormState,
  type SignUpFormState,
} from './register-form-state';

// The API is slow on purpose where it hashes a password.
const TIMEOUT_MS = 10_000;

// The sign-up only answers after the API tried to send the email, which a
// slow SMTP server holds for more than 15 s. Giving up before that would
// show an error for an account that was created.
const REGISTER_TIMEOUT_MS = 30_000;

type Credentials = z.infer<typeof loginSchema>;

// The email of every form of the account: the rules are the API's.
const emailSchema = z
  .string(EMAIL_MESSAGES.missing)
  .trim()
  .min(1, EMAIL_MESSAGES.missing)
  .pipe(z.email(EMAIL_MESSAGES.invalid));

// Only the shape, and what stops a call that cannot work: the rules of the
// fields are the ones of the API, which answers a 400 by field.
const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string(LOGIN_MESSAGES.password.missing)
    .min(1, LOGIN_MESSAGES.password.missing),
});

// The same: a short password or a name of spaces goes to the API, whose 400
// becomes the error of the field.
const registerSchema = z.object({
  email: emailSchema,
  password: z
    .string(REGISTER_MESSAGES.password.missing)
    .min(1, REGISTER_MESSAGES.password.missing),
  organizationName: z
    .string(REGISTER_MESSAGES.organizationName.missing)
    .min(1, REGISTER_MESSAGES.organizationName.missing),
});

// The email is the one of the invitation, which the field shows and the API
// checks against it. The token is the API's to refuse: a form without one
// goes to it as empty, and its 400 on the token tells the invitation is no
// longer valid.
const invitationRegisterSchema = registerSchema
  .omit({ organizationName: true })
  .extend({ invitationToken: z.string().catch('') });

/** The body of `POST /auth/register`, of one form or the other. */
type SignUpBody =
  z.infer<typeof registerSchema> | z.infer<typeof invitationRegisterSchema>;

const forgotPasswordSchema = z.object({ email: emailSchema });

// The length of the password is the API's to check. That both are the same
// is the only rule of the web: the API gets one password.
const resetPasswordSchema = z
  .object({
    password: z
      .string(RESET_PASSWORD_MESSAGES.password.missing)
      .min(1, RESET_PASSWORD_MESSAGES.password.missing),
    passwordConfirmation: z
      .string(RESET_PASSWORD_MESSAGES.passwordConfirmation.missing)
      .min(1, RESET_PASSWORD_MESSAGES.passwordConfirmation.missing),
  })
  .refine((form) => form.password === form.passwordConfirmation, {
    path: ['passwordConfirmation'],
    message: RESET_PASSWORD_MESSAGES.passwordConfirmation.invalid,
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
 * Asks the API for the account and signs in with the same credentials, as
 * `login` does. Gives back the problem of a refusal, `undefined` when the
 * API did not answer; when only the sign-in fails, goes to the login, which
 * tells the account was created.
 */
async function signUp(
  body: SignUpBody,
): Promise<{ tokens: TokenPair } | { refused: Problem | undefined }> {
  let api;
  let answer;
  try {
    api = await getRequestApi();
    answer = await api.POST('/api/v1/auth/register', {
      body,
      signal: AbortSignal.timeout(REGISTER_TIMEOUT_MS),
    });
  } catch {
    // The API did not answer.
    return { refused: undefined };
  }
  if (!answer.data) return { refused: answer.error };

  // The account exists from here on: whatever the sign-in answers, the
  // session the browser had ends, against session fixation.
  const { email, password } = body;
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
  return { tokens };
}

/**
 * What a sign-up form shows of the refusal of the API: the errors of its
 * `fields`, or the error of the form, with the login when the email is
 * taken.
 */
function refusedSignUp<Field extends RegisterField>(
  problem: Problem | undefined,
  fields: readonly Field[],
  problems: Record<string, string>,
): Omit<SignUpFormState<Field, unknown>, 'values'> {
  const fieldErrors = problemFieldErrors(
    problem,
    refusedMessages(REGISTER_MESSAGES),
    fields,
  );
  if (fieldErrors) return { fieldErrors };
  return {
    formError: problemMessage(problem, problems),
    emailTaken: problemCode(problem) === 'email_already_registered',
  };
}

/**
 * Signs up with an organization of its own: checks the form, and goes to
 * the account once signed in.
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

  const result = await signUp(parsed.data);
  if ('refused' in result) {
    return {
      values,
      ...refusedSignUp(result.refused, REGISTER_FIELDS, REGISTER_PROBLEMS),
    };
  }
  redirect(DEFAULT_NEXT);
}

/**
 * Signs up from the invitation of the token of the form, with its email:
 * the account is a member of its organization, its email verified. Goes to
 * the account, which tells the organization joined.
 */
export async function registerFromInvitation(
  _previous: InvitationRegisterFormState,
  formData: FormData,
): Promise<InvitationRegisterFormState> {
  const parsed = invitationRegisterSchema.safeParse(
    Object.fromEntries(formData),
  );
  if (!parsed.success) {
    return {
      values: {},
      fieldErrors: issueFieldErrors(
        parsed.error.issues,
        INVITATION_REGISTER_FIELDS,
      ),
    };
  }

  const result = await signUp(parsed.data);
  if ('refused' in result) {
    const { refused } = result;
    if (
      isRefusedLinkToken(refused, 'invalid_invitation_token', 'invitationToken')
    ) {
      return {
        values: {},
        formError: INVITATION_REGISTER_PROBLEMS.invalid_invitation_token,
      };
    }
    return {
      values: {},
      ...refusedSignUp(
        result.refused,
        INVITATION_REGISTER_FIELDS,
        INVITATION_REGISTER_PROBLEMS,
      ),
    };
  }
  const organizationId = await onlyOrganizationOf(result.tokens.accessToken);
  redirect(
    organizationId ? invitationAcceptedPath(organizationId) : DEFAULT_NEXT,
  );
}

/**
 * The id of the organization of an account just created from an
 * invitation, its only one. `undefined` when the API does not tell: only
 * the notice of the account page depends on it.
 */
async function onlyOrganizationOf(
  accessToken: string,
): Promise<string | undefined> {
  try {
    const api = await getRequestApi(accessToken);
    const { data } = await api.GET('/api/v1/organizations', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return data?.items[0]?.id;
  } catch {
    return undefined;
  }
}

/**
 * Whether the API refused the token of the link of an email: `code`, for
 * one it does not take, or a 400 on `field`, for a text that is not one.
 * Either way, the link is of no use.
 */
function isRefusedLinkToken(
  problem: Problem | undefined,
  code: string,
  field = 'token',
): boolean {
  const found = problemCode(problem);
  return (
    found === code ||
    (found === 'validation_error' &&
      !!problem?.errors?.some(({ path }) => path === field))
  );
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

/**
 * Asks the API for a reset link to `email`. The answer is the same whether
 * or not the email has an account: the API tells nothing, and nor does the
 * page.
 */
export async function requestPasswordReset(
  _previous: ForgotPasswordFormState,
  formData: FormData,
): Promise<ForgotPasswordFormState> {
  const values = { email: textOf(formData, 'email') };

  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      values,
      fieldErrors: issueFieldErrors(
        parsed.error.issues,
        FORGOT_PASSWORD_FIELDS,
      ),
    };
  }

  let answer;
  try {
    const api = await getRequestApi();
    answer = await api.POST('/api/v1/auth/password/forgot', {
      body: parsed.data,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The API did not answer.
    return { values, formError: problemMessage(undefined) };
  }
  if (answer.response.ok) return { values, sent: true };
  const fieldErrors = problemFieldErrors(
    answer.error,
    refusedMessages(FORGOT_PASSWORD_MESSAGES),
    FORGOT_PASSWORD_FIELDS,
  );
  return fieldErrors
    ? { values, fieldErrors }
    : {
        values,
        formError: problemMessage(answer.error, LINK_REQUEST_PROBLEMS),
      };
}

/**
 * Sets a new password with the token of the link of the reset email. The
 * API signs the account out everywhere; this browser loses its cookie too,
 * whatever account it was of, and goes to the login: no automatic sign-in.
 */
export async function resetPassword(
  _previous: ResetPasswordFormState,
  formData: FormData,
): Promise<ResetPasswordFormState> {
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      values: {},
      fieldErrors: issueFieldErrors(parsed.error.issues, RESET_PASSWORD_FIELDS),
    };
  }

  let answer;
  try {
    const api = await getRequestApi();
    answer = await api.POST('/api/v1/auth/password/reset', {
      body: {
        token: textOf(formData, 'token'),
        password: parsed.data.password,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The API did not answer.
    return { values: {}, formError: problemMessage(undefined) };
  }
  if (!answer.data) {
    const { error } = answer;
    if (isRefusedLinkToken(error, 'invalid_password_reset_token')) {
      return { values: {}, invalidLink: true };
    }
    const fieldErrors = problemFieldErrors(
      error,
      refusedMessages(RESET_PASSWORD_MESSAGES),
      RESET_PASSWORD_FIELDS,
    );
    return fieldErrors
      ? { values: {}, fieldErrors }
      : { values: {}, formError: problemMessage(error) };
  }

  // The API revoked every session of the account. The session of the
  // browser may be of another account: that one is revoked too, as on a
  // logout, and the cookie goes either way.
  await signOut();
  redirect(PASSWORD_RESET_LOGIN_PATH);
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
  await signOut();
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
