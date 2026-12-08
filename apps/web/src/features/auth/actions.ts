'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { problemFieldErrors, problemMessage } from '@/lib/api/problems';
import { getRequestApi } from '@/lib/api/request-api';
import { renewSession } from '@/lib/session/renew-session';
import { revokeSession } from '@/lib/session/revoke-session';
import { safeNext } from '@/lib/session/safe-next';
import { createSession, deleteSession } from '@/lib/session/session';
import {
  LOGIN_FIELDS,
  LOGIN_MESSAGES,
  type LoginFieldErrors,
  type LoginFormState,
} from './login-form-state';

// The API is slow on purpose where it hashes a password.
const TIMEOUT_MS = 10_000;

// What the codes of the API mean in this form.
const LOGIN_PROBLEMS = { invalid_credentials: 'Email ou senha incorretos.' };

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

/**
 * Signs in: checks the form, asks the API for the tokens, revokes the
 * session the browser already had, writes the cookie and goes to `next`.
 */
export async function login(
  _previous: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const email = formData.get('email');
  const values = { email: typeof email === 'string' ? email : '' };

  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const fieldErrors: LoginFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = LOGIN_FIELDS.find((name) => name === issue.path[0]);
      // The first issue of a field is the one it shows.
      if (field) fieldErrors[field] ??= issue.message;
    }
    return { values, fieldErrors };
  }

  let answer;
  try {
    const api = await getRequestApi();
    answer = await api.POST('/api/v1/auth/login', {
      body: parsed.data,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The API did not answer.
    return { values, formError: problemMessage(undefined) };
  }
  const { data: tokens, error } = answer;
  if (!tokens) {
    const fieldErrors = problemFieldErrors(
      error,
      { email: LOGIN_MESSAGES.email.invalid },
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
