import type { FieldMessages, FormState } from '@/lib/form/form-state';
import { EMAIL_MESSAGES } from '../account-fields';

/** The fields of the login form. */
export const LOGIN_FIELDS = ['email', 'password'] as const;
export type LoginField = (typeof LOGIN_FIELDS)[number];

/** The label of each field, for the links of the alert. */
export const LOGIN_LABELS = {
  email: 'Email',
  password: 'Senha',
} satisfies Record<LoginField, string>;

export const LOGIN_MESSAGES = {
  email: EMAIL_MESSAGES,
  password: { missing: 'Informe sua senha' },
} satisfies Record<LoginField, FieldMessages>;

export type LoginFormState = FormState<LoginField, { email: string }>;

export const INITIAL_LOGIN_STATE: LoginFormState = { values: { email: '' } };
