import {
  ACCOUNT_NAME_LIMITS,
  ACCOUNT_NAME_MESSAGES,
} from '@/lib/form/account-name';
import type { FieldMessages, FormState } from '@/lib/form/form-state';
import {
  NEW_PASSWORD_LIMITS,
  NEW_PASSWORD_MESSAGES,
} from '@/lib/form/new-password';
import { EMAIL_MESSAGES } from '../account-fields';

/** The fields of the sign-up form. */
export const REGISTER_FIELDS = ['name', 'email', 'password'] as const;
export type RegisterField = (typeof REGISTER_FIELDS)[number];

/** The label of each field, for the links of the alert. */
export const REGISTER_LABELS = {
  name: 'Nome',
  email: 'Email',
  password: 'Senha',
} satisfies Record<RegisterField, string>;

/**
 * The limits of the API, which the attributes of the inputs repeat: the
 * rules are its own, in `apps/api/src/auth/auth.schemas.ts`.
 */
export const REGISTER_LIMITS = {
  name: ACCOUNT_NAME_LIMITS,
  email: { maxLength: 254 },
  password: NEW_PASSWORD_LIMITS,
} satisfies Record<RegisterField, { minLength?: number; maxLength: number }>;

export const REGISTER_MESSAGES = {
  name: ACCOUNT_NAME_MESSAGES,
  email: EMAIL_MESSAGES,
  password: { missing: 'Crie uma senha', ...NEW_PASSWORD_MESSAGES },
} satisfies Record<RegisterField, FieldMessages>;

/** What the Server Action of a sign-up form gives back to it. */
export interface SignUpFormState<
  Field extends RegisterField,
  Values,
> extends FormState<Field, Values> {
  /** The email already has an account: the alert links to the login. */
  emailTaken?: boolean;
}

export type RegisterFormState = SignUpFormState<
  RegisterField,
  { name: string; email: string }
>;

export const INITIAL_REGISTER_STATE: RegisterFormState = {
  values: { name: '', email: '' },
};

/**
 * The fields of the sign-up from an invitation: the email is the one of the
 * invitation, shown and not to be changed. The organization is the one of
 * the invitation.
 */
export const INVITATION_REGISTER_FIELDS = [
  'name',
  'email',
  'password',
] as const satisfies readonly RegisterField[];
export type InvitationRegisterField =
  (typeof INVITATION_REGISTER_FIELDS)[number];

export type InvitationRegisterFormState = SignUpFormState<
  InvitationRegisterField,
  { name: string }
>;

export const INITIAL_INVITATION_REGISTER_STATE: InvitationRegisterFormState = {
  values: { name: '' },
};
