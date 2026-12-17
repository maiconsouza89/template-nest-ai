import type { FieldMessages } from './form-state';

/**
 * The limits of a new password, the API's rule in
 * `apps/api/src/auth/auth.schemas.ts`, which the attributes repeat. The
 * same in the sign-up, in the reset and in the change of the password.
 */
export const NEW_PASSWORD_LIMITS = { minLength: 12, maxLength: 128 };

/** What a new password shows when it is out of the limits. */
export const NEW_PASSWORD_MESSAGES = {
  tooShort: 'Use pelo menos 12 caracteres',
  invalid: 'Use de 12 a 128 caracteres',
} satisfies Omit<FieldMessages, 'missing'>;
