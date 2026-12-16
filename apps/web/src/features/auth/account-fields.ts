import type { FieldMessages } from '@/lib/form/form-state';

/** The messages of an email field, in every form of the account. */
export const EMAIL_MESSAGES = {
  missing: 'Informe seu email',
  invalid: 'Informe um email válido',
} satisfies FieldMessages;
