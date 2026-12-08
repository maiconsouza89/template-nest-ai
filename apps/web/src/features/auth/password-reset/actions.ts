'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { problemFieldErrors, problemMessage } from '@/lib/api/problems';
import { getRequestApi } from '@/lib/api/request-api';
import { textOf } from '@/lib/form/form-data';
import { issueFieldErrors, refusedMessages } from '@/lib/form/form-state';
import { PASSWORD_RESET_LOGIN_PATH } from '@/lib/navigation';
import { signOut } from '@/lib/session/revoke-session';
import { emailSchema } from '../account-schemas';
import {
  isRefusedLinkToken,
  LINK_REQUEST_PROBLEMS,
} from '../link-request-problems';
import {
  FORGOT_PASSWORD_FIELDS,
  FORGOT_PASSWORD_MESSAGES,
  type ForgotPasswordFormState,
  RESET_PASSWORD_FIELDS,
  RESET_PASSWORD_MESSAGES,
  type ResetPasswordFormState,
} from './password-reset-form-state';
import { sendResetLink } from './send-reset-link.api';
import { setNewPassword } from './set-new-password.api';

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

  const answer = await sendResetLink(await getRequestApi(), parsed.data.email);
  if (answer.ok) return { values, sent: true };
  const fieldErrors = problemFieldErrors(
    answer.problem,
    refusedMessages(FORGOT_PASSWORD_MESSAGES),
    FORGOT_PASSWORD_FIELDS,
  );
  return fieldErrors
    ? { values, fieldErrors }
    : {
        values,
        formError: problemMessage(answer.problem, LINK_REQUEST_PROBLEMS),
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

  const answer = await setNewPassword(await getRequestApi(), {
    token: textOf(formData, 'token'),
    password: parsed.data.password,
  });
  if (!answer.ok) {
    const { problem } = answer;
    if (isRefusedLinkToken(problem, 'invalid_password_reset_token')) {
      return { values: {}, invalidLink: true };
    }
    const fieldErrors = problemFieldErrors(
      problem,
      refusedMessages(RESET_PASSWORD_MESSAGES),
      RESET_PASSWORD_FIELDS,
    );
    return fieldErrors
      ? { values: {}, fieldErrors }
      : { values: {}, formError: problemMessage(problem) };
  }

  // The API revoked every session of the account. The session of the
  // browser may be of another account: that one is revoked too, as on a
  // logout, and the cookie goes either way.
  await signOut();
  redirect(PASSWORD_RESET_LOGIN_PATH);
}
