/** The fields of the login form. */
export const LOGIN_FIELDS = ['email', 'password'] as const;
export type LoginField = (typeof LOGIN_FIELDS)[number];
export type LoginFieldErrors = Partial<Record<LoginField, string>>;

/** The label of each field, for the links of the alert. */
export const LOGIN_LABELS = {
  email: 'Email',
  password: 'Senha',
} satisfies Record<LoginField, string>;

/** The messages of one field: when it is empty and when it is not valid. */
export interface FieldMessages {
  missing: string;
  invalid?: string;
}

/**
 * The messages of the fields, the same in the browser and in the Server
 * Action: the form shows the same errors without JavaScript.
 */
export const LOGIN_MESSAGES = {
  email: {
    missing: 'Informe seu email',
    invalid: 'Informe um email válido',
  },
  password: { missing: 'Informe sua senha' },
} satisfies Record<LoginField, FieldMessages>;

/** What the Server Action of the login gives back to the form. */
export interface LoginFormState {
  /** What goes back into the fields. Never the password. */
  values: { email: string };
  /** An error of the whole form, such as a wrong password. */
  formError?: string;
  fieldErrors?: LoginFieldErrors;
}

export const INITIAL_LOGIN_STATE: LoginFormState = { values: { email: '' } };
