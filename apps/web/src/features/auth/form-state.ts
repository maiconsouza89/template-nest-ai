/**
 * The messages of one field. The same in the browser and in the Server
 * Action: a form shows the same errors without JavaScript.
 */
export interface FieldMessages {
  /** When it is empty. */
  missing: string;
  /** When it is not valid, for the browser or for the API. */
  invalid?: string;
  /** When it is shorter than its `minLength`. */
  tooShort?: string;
}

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

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

/** What the Server Action of a form gives back to it. */
export interface FormState<Field extends string, Values> {
  /** What goes back into the fields. Never a password. */
  values: Values;
  /** An error of the whole form, such as a wrong password. */
  formError?: string;
  fieldErrors?: FieldErrors<Field>;
}

/** The text of a field of a form, or empty when it is not text. */
export function textOf(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === 'string' ? value : '';
}

/**
 * The errors by field of the issues of a schema: the first issue of a field
 * is the one it shows.
 */
export function issueFieldErrors<Field extends string>(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
  fields: readonly Field[],
): FieldErrors<Field> {
  const errors: FieldErrors<Field> = {};
  for (const issue of issues) {
    const field = fields.find((name) => name === issue.path[0]);
    if (field) errors[field] ??= issue.message;
  }
  return errors;
}

/** What each field shows when the API refuses its value. */
export function refusedMessages<Field extends string>(
  messages: Record<Field, FieldMessages>,
): Record<Field, string> {
  const refused = {} as Record<Field, string>;
  for (const field in messages) {
    refused[field] = messages[field].invalid ?? messages[field].missing;
  }
  return refused;
}
