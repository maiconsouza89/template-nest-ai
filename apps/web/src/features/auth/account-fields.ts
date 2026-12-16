import type { FieldMessages } from '@/lib/form/form-state';

/** The messages of an email field, in every form of the account. */
export const EMAIL_MESSAGES = {
  missing: 'Informe seu email',
  invalid: 'Informe um email válido',
} satisfies FieldMessages;

/**
 * The limits of a new password, the API's rule in
 * `apps/api/src/auth/auth.schemas.ts`, which the attributes repeat.
 */
export const NEW_PASSWORD_LIMITS = { minLength: 12, maxLength: 128 };

/** What a new password shows when it is out of the limits. */
export const NEW_PASSWORD_MESSAGES = {
  tooShort: 'Use pelo menos 12 caracteres',
  invalid: 'Use de 12 a 128 caracteres',
} satisfies Omit<FieldMessages, 'missing'>;
