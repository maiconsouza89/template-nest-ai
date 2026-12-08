'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { problemFieldErrors, problemMessage } from '@/lib/api/problems';
import { getRequestApi } from '@/lib/api/request-api';
import { textOf } from '@/lib/form/form-data';
import { issueFieldErrors, refusedMessages } from '@/lib/form/form-state';
import { revokeSession } from '@/lib/session/revoke-session';
import { safeNext } from '@/lib/session/safe-next';
import { createSession } from '@/lib/session/session';
import { emailSchema } from '../account-schemas';
import { requestTokens } from '../request-tokens';
import {
  LOGIN_FIELDS,
  LOGIN_MESSAGES,
  type LoginFormState,
} from './login-form-state';
import { LOGIN_PROBLEMS } from './login-problems';

// Only the shape, and what stops a call that cannot work: the rules of the
// fields are the ones of the API, which answers a 400 by field.
const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string(LOGIN_MESSAGES.password.missing)
    .min(1, LOGIN_MESSAGES.password.missing),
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
 * The `next` of the login page the form was posted from. Without
 * JavaScript, the form does not carry it: the field that does is rendered
 * in the browser.
 */
async function nextOfReferer(): Promise<string | null> {
  const referer = (await headers()).get('referer');
  return URL.parse(referer ?? '')?.searchParams.get('next') ?? null;
}
