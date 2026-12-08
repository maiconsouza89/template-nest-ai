'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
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
  invitationAcceptedPath,
  REGISTERED_LOGIN_PATH,
} from '@/lib/navigation';
import type { TokenPair } from '@/lib/session/renewal';
import { revokeSession } from '@/lib/session/revoke-session';
import { DEFAULT_NEXT } from '@/lib/session/safe-next';
import { createSession, deleteSession } from '@/lib/session/session';
import { emailSchema } from '../account-schemas';
import { isRefusedLinkToken } from '../link-request-problems';
import { requestTokens } from '../request-tokens';
import {
  INVITATION_REGISTER_FIELDS,
  type InvitationRegisterFormState,
  REGISTER_FIELDS,
  REGISTER_MESSAGES,
  type RegisterField,
  type RegisterFormState,
  type SignUpFormState,
} from './register-form-state';
import {
  INVITATION_REGISTER_PROBLEMS,
  REGISTER_PROBLEMS,
} from './register-problems';

// For `GET /organizations`, after the sign-up.
const TIMEOUT_MS = 10_000;

// The sign-up only answers after the API tried to send the email, which a
// slow SMTP server holds for more than 15 s. Giving up before that would
// show an error for an account that was created.
const REGISTER_TIMEOUT_MS = 30_000;

// Only the shape, and what stops a call that cannot work: a short password
// or a name of spaces goes to the API, whose 400 becomes the error of the
// field.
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

/**
 * Asks the API for the account and signs in with the same credentials, as
 * the login does. Gives back the problem of a refusal, `undefined` when the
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
