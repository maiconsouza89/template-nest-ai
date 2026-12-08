import type { FieldMessages, FormState } from './form-state';

/** The fields of the sign-up form. */
export const REGISTER_FIELDS = [
  'email',
  'password',
  'organizationName',
] as const;
export type RegisterField = (typeof REGISTER_FIELDS)[number];

/** The label of each field, for the links of the alert. */
export const REGISTER_LABELS = {
  email: 'Email',
  password: 'Senha',
  organizationName: 'Nome da organização',
} satisfies Record<RegisterField, string>;

/**
 * The limits of the API, which the attributes of the inputs repeat: the
 * rules are its own, in `apps/api/src/auth/auth.schemas.ts`.
 */
export const REGISTER_LIMITS = {
  email: { maxLength: 254 },
  password: { minLength: 12, maxLength: 128 },
  organizationName: { maxLength: 100 },
} satisfies Record<RegisterField, { minLength?: number; maxLength: number }>;

export const REGISTER_MESSAGES = {
  email: {
    missing: 'Informe seu email',
    invalid: 'Informe um email válido',
  },
  password: {
    missing: 'Crie uma senha',
    tooShort: 'Use pelo menos 12 caracteres',
    invalid: 'Use de 12 a 128 caracteres',
  },
  organizationName: {
    missing: 'Informe o nome da organização',
    invalid: 'Use um nome de 1 a 100 caracteres',
  },
} satisfies Record<RegisterField, FieldMessages>;

export interface RegisterFormState extends FormState<
  RegisterField,
  { email: string; organizationName: string }
> {
  /** The email already has an account: the alert links to the login. */
  emailTaken?: boolean;
}

export const INITIAL_REGISTER_STATE: RegisterFormState = {
  values: { email: '', organizationName: '' },
};
