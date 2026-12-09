import {
  type Problem,
  problemCode,
  problemFieldErrors,
  problemMessage,
} from '@/lib/api/problems';
import type { FormState } from '@/lib/form/form-state';

// What the codes of the problems of the API mean in the actions of an
// organization, for `problemMessage()`. The codes every form shares are in
// `@/lib/api/problems`.
export const ORGANIZATION_PROBLEMS = {
  email_unverified: 'Confirme seu email para mudar a organização.',
  forbidden: 'Você não tem mais permissão para isso.',
  organization_not_found: 'Organização não encontrada',
  last_owner:
    'A organização precisa de outro proprietário. Promova outro membro antes.',
  already_member: 'Este email já é de um membro da organização',
  email_delivery_failed: 'Não foi possível enviar o convite. Tente de novo.',
};

/** What a Server Action of an organization gives back to its form. */
export type OrganizationActionState<Field extends string, Values> = FormState<
  Field,
  Values
> & {
  /** The text of the alert of success. */
  success?: string;
  /** The email of the account is not verified: the alert links to it. */
  unverified?: boolean;
};

/**
 * The state of a form of an organization the API refused: the errors of
 * its `fields` of a `validation_error`, or else the error of the form.
 */
export function refusedState<Field extends string, Values>(
  problem: Problem | undefined,
  values: Values,
  fieldMessages: Partial<Record<Field, string>>,
  fields: readonly Field[],
): OrganizationActionState<Field, Values> {
  const fieldErrors = problemFieldErrors(problem, fieldMessages, fields);
  if (fieldErrors) return { values, fieldErrors };
  const unverified = problemCode(problem) === 'email_unverified';
  return {
    values,
    formError: problemMessage(problem, ORGANIZATION_PROBLEMS),
    ...(unverified && { unverified }),
  };
}
