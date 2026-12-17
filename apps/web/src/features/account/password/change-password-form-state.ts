import type { FieldMessages, FormState } from '@/lib/form/form-state';
import {
  NEW_PASSWORD_LIMITS,
  NEW_PASSWORD_MESSAGES,
} from '@/lib/form/new-password';

/** The fields of the form that changes the password. */
export const CHANGE_PASSWORD_FIELDS = [
  'currentPassword',
  'newPassword',
  'newPasswordConfirmation',
] as const;
export type ChangePasswordField = (typeof CHANGE_PASSWORD_FIELDS)[number];

/** The label of each field, for the links of the alert. */
export const CHANGE_PASSWORD_LABELS = {
  currentPassword: 'Senha atual',
  newPassword: 'Nova senha',
  newPasswordConfirmation: 'Confirmar nova senha',
} satisfies Record<ChangePasswordField, string>;

/** The limits of the API, which the attributes of the inputs repeat. */
export const CHANGE_PASSWORD_LIMITS = {
  // As the login: a password set under older rules still proves the account.
  currentPassword: { maxLength: 1024 },
  newPassword: NEW_PASSWORD_LIMITS,
  newPasswordConfirmation: { maxLength: NEW_PASSWORD_LIMITS.maxLength },
} satisfies Record<
  ChangePasswordField,
  { minLength?: number; maxLength: number }
>;

export const CHANGE_PASSWORD_MESSAGES = {
  // The API is the one that knows it: its 422 shows here.
  currentPassword: {
    missing: 'Informe a senha atual',
    invalid: 'Senha atual incorreta',
  },
  newPassword: { missing: 'Crie uma senha nova', ...NEW_PASSWORD_MESSAGES },
  // The only rule the API does not have: it is checked by the Server Action.
  newPasswordConfirmation: {
    missing: 'Confirme a senha nova',
    invalid: 'As senhas não conferem',
  },
} satisfies Record<ChangePasswordField, FieldMessages>;

/** Never a value back: the form only has passwords. */
export type ChangePasswordFormState = FormState<
  ChangePasswordField,
  Record<string, never>
>;

export const INITIAL_CHANGE_PASSWORD_STATE: ChangePasswordFormState = {
  values: {},
};
