import type { components } from './schema';

export type Problem = components['schemas']['ProblemDetails'];

/** What the user reads when the API fails in a way the web has no text for. */
export const GENERIC_ERROR = 'Algo deu errado. Tente de novo.';

/** What the user reads under a field the API refused with no text here. */
export const GENERIC_FIELD_ERROR = 'Valor inválido.';

// By the code of the problem, the `<code>` of its `type` `/problems/<code>`:
// the `detail` is in English and may change.
// Only the codes that mean the same in every form: a form passes its own.
const MESSAGES: Record<string, string> = {
  too_many_requests: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
};

const PREFIX = '/problems/';

/** The stable code of a problem of the API, or `undefined` without one. */
export function problemCode(problem: Problem | undefined): string | undefined {
  // Not every error body is a problem: a gateway in front of the API answers
  // HTML or another JSON, which the types do not show.
  const type: unknown = (problem as { type?: unknown } | undefined)?.type;
  return typeof type === 'string' && type.startsWith(PREFIX)
    ? type.slice(PREFIX.length)
    : undefined;
}

/**
 * The message of a problem of the API, in pt-BR: the one of `messages`, what
 * its code means to the caller, or else the one every form shares. The
 * generic one for a code with no text and for no problem at all, as when the
 * API is down.
 */
export function problemMessage(
  problem: Problem | undefined,
  messages: Record<string, string> = {},
): string {
  const code = problemCode(problem) ?? '';
  // Own keys only: a code such as `constructor` is not a text.
  if (Object.hasOwn(messages, code)) return messages[code];
  return Object.hasOwn(MESSAGES, code) ? MESSAGES[code] : GENERIC_ERROR;
}

/**
 * The errors by field of a 400 `validation_error`: one per `errors[].path`
 * that is a field of the form, with the text of `messages`. `null` for any
 * other problem, and when no error is of a field of the form.
 */
export function problemFieldErrors<Field extends string>(
  problem: Problem | undefined,
  messages: Partial<Record<Field, string>>,
  fields: readonly Field[],
): Partial<Record<Field, string>> | null {
  if (problemCode(problem) !== 'validation_error') return null;
  const errors: Partial<Record<Field, string>> = {};
  const invalid = Array.isArray(problem?.errors) ? problem.errors : [];
  for (const { path } of invalid) {
    const field = fields.find((name) => name === path);
    if (field) errors[field] = messages[field] ?? GENERIC_FIELD_ERROR;
  }
  return Object.keys(errors).length > 0 ? errors : null;
}
