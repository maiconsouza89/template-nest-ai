'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import {
  problemCode,
  problemFieldErrors,
  problemMessage,
} from '@/lib/api/problems';
import { issueFieldErrors, refusedMessages } from '@/lib/form/form-state';
import { accountTabPath, PASSWORD_CHANGED_PATH } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { deleteSession, writeSession } from '@/lib/session/session';
import { redirectToAccount } from '../redirect-to-account';
import { changePassword } from './change-password.api';
import {
  CHANGE_PASSWORD_FIELDS,
  CHANGE_PASSWORD_MESSAGES,
  type ChangePasswordFormState,
} from './change-password-form-state';

const required = (message: string) => z.string(message).min(1, message);

// Only what stops a call that cannot work: the rules of the new password
// are the API's. That both are the same is the only rule of the web: the
// API gets one new password.
const changePasswordSchema = z
  .object({
    currentPassword: required(CHANGE_PASSWORD_MESSAGES.currentPassword.missing),
    newPassword: required(CHANGE_PASSWORD_MESSAGES.newPassword.missing),
    newPasswordConfirmation: required(
      CHANGE_PASSWORD_MESSAGES.newPasswordConfirmation.missing,
    ),
  })
  .refine((form) => form.newPassword === form.newPasswordConfirmation, {
    path: ['newPasswordConfirmation'],
    message: CHANGE_PASSWORD_MESSAGES.newPasswordConfirmation.invalid,
  });

/**
 * Changes the password of the account, with its current one, and shows the
 * tab Security again with the notice. The API ends the other sessions of
 * the account and goes on with this one under a new token, which the
 * cookie of the browser gets: the account stays signed in.
 */
export async function changePasswordAction(
  _previous: ChangePasswordFormState,
  formData: FormData,
): Promise<ChangePasswordFormState> {
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      values: {},
      fieldErrors: issueFieldErrors(
        parsed.error.issues,
        CHANGE_PASSWORD_FIELDS,
      ),
    };
  }

  const page = accountTabPath('security');
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await changePassword(api, {
    currentPassword: parsed.data.currentPassword,
    newPassword: parsed.data.newPassword,
  });
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) {
    await writeSession(answer.data);
    redirectToAccount(PASSWORD_CHANGED_PATH);
  }
  if (answer.status && answer.status < 300) {
    // Changed, with no new session in the answer: the one of the cookie
    // ended with the others, and only a login opens another.
    await deleteSession();
    redirect(loginPath(page));
  }
  if (problemCode(answer.problem) === 'invalid_password') {
    return {
      values: {},
      fieldErrors: {
        currentPassword: CHANGE_PASSWORD_MESSAGES.currentPassword.invalid,
      },
    };
  }
  const fieldErrors = problemFieldErrors(
    answer.problem,
    refusedMessages(CHANGE_PASSWORD_MESSAGES),
    CHANGE_PASSWORD_FIELDS,
  );
  return fieldErrors
    ? { values: {}, fieldErrors }
    : { values: {}, formError: problemMessage(answer.problem) };
}
