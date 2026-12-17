import type { FieldMessages } from './form-state';

/**
 * The limit of the name of the account, the API's rule of 1 to 100
 * characters once trimmed, which the attribute repeats. The same in the
 * sign-up and in the profile.
 */
export const ACCOUNT_NAME_LIMITS = { maxLength: 100 };

/** The messages of the name of the account. */
export const ACCOUNT_NAME_MESSAGES = {
  missing: 'Informe o seu nome',
  invalid: 'Use um nome de 1 a 100 caracteres',
} satisfies FieldMessages;
