import type { FieldMessages, FormState } from '@/lib/form/form-state';
import {
  NEW_PASSWORD_LIMITS,
  NEW_PASSWORD_MESSAGES,
} from '@/lib/form/new-password';
import { EMAIL_MESSAGES } from '../account-fields';

// ── Asking for the link ─────────────────────────────────────────────────

/** The fields of the form that asks for a reset link. */
export const FORGOT_PASSWORD_FIELDS = ['email'] as const;
export type ForgotPasswordField = (typeof FORGOT_PASSWORD_FIELDS)[number];

export const FORGOT_PASSWORD_LABELS = {
  email: 'Email',
} satisfies Record<ForgotPasswordField, string>;

export const FORGOT_PASSWORD_MESSAGES = {
  email: EMAIL_MESSAGES,
} satisfies Record<ForgotPasswordField, FieldMessages>;

export interface ForgotPasswordFormState extends FormState<
  ForgotPasswordField,
  { email: string }
> {
  /**
   * The API took the request. Whether the email has an account is never
   * told: the page says the same either way.
   */
  sent?: boolean;
}

export const INITIAL_FORGOT_PASSWORD_STATE: ForgotPasswordFormState = {
  values: { email: '' },
};

// ── Setting the new password ────────────────────────────────────────────

/** The fields of the form of the link of the reset email. */
export const RESET_PASSWORD_FIELDS = [
  'password',
  'passwordConfirmation',
] as const;
export type ResetPasswordField = (typeof RESET_PASSWORD_FIELDS)[number];

export const RESET_PASSWORD_LABELS = {
  password: 'Senha nova',
  passwordConfirmation: 'Confirme a senha nova',
} satisfies Record<ResetPasswordField, string>;

/** The limits of the API, which the attributes of the inputs repeat. */
export const RESET_PASSWORD_LIMITS = {
  password: NEW_PASSWORD_LIMITS,
  passwordConfirmation: { maxLength: NEW_PASSWORD_LIMITS.maxLength },
} satisfies Record<
  ResetPasswordField,
  { minLength?: number; maxLength: number }
>;

export const RESET_PASSWORD_MESSAGES = {
  password: { missing: 'Crie uma senha nova', ...NEW_PASSWORD_MESSAGES },
  // The only rule the API does not have: it is checked by the Server Action.
  passwordConfirmation: {
    missing: 'Confirme a senha nova',
    invalid: 'As senhas não conferem',
  },
} satisfies Record<ResetPasswordField, FieldMessages>;

/** Never a value back: the form only has passwords. */
export interface ResetPasswordFormState extends FormState<
  ResetPasswordField,
  Record<string, never>
> {
  /** The link was used, expired, or has no token: the form is of no use. */
  invalidLink?: boolean;
}
