import { refresh } from 'next/cache';
import type { Route } from 'next';
import { redirect } from 'next/navigation';
import {
  type Problem,
  problemCode,
  problemFieldErrors,
  problemMessage,
} from '@/lib/api/problems';
import {
  type FieldMessages,
  type FormState,
  refusedMessages,
} from '@/lib/form/form-state';
import { actionRefusedPath } from '@/lib/navigation';

// What the codes of the problems of the API mean in the actions of an
// organization, for `problemMessage()`. The codes every form shares are in
// `@/lib/api/problems`.
export const ORGANIZATION_PROBLEMS = {
  email_unverified: 'Confirme seu email para mudar a organização.',
  forbidden: 'Você não tem mais permissão para isso.',
  organization_not_found: 'Organização não encontrada',
  last_owner:
    'A organização precisa de outro proprietário. Promova outro membro antes.',
  // The notice puts the email of the member in it, when it has it.
  member_not_found: 'O membro não está mais na organização.',
  already_member: 'Este email já é de um membro da organização',
  email_delivery_failed: 'Não foi possível enviar o convite. Tente de novo.',
  invitation_not_found: 'O convite não existe mais.',
  already_owner: 'Este membro já é proprietário da organização.',
};

/** What the Server Action of an action of the page of an organization gives back. */
export type OrganizationActionState<Field extends string, Values> = FormState<
  Field,
  Values
> & {
  /** The text of the alert of success, for an action that stays on the page. */
  success?: string;
  /** The email of the account is not verified: the alert links to it. */
  unverified?: boolean;
};

/**
 * What an action shows of the refusal of the API: the errors of `fields`
 * of a `validation_error`, with the texts of `messages`, or else the error
 * of the form, with the link to the account when its email is not
 * verified. An action with no field passes neither. The texts of the
 * codes are the ones of `problems`.
 */
export function refusedState<Field extends string, Values>(
  problem: Problem | undefined,
  values: Values,
  messages?: Record<Field, FieldMessages>,
  fields: readonly Field[] = [],
  problems: Record<string, string> = ORGANIZATION_PROBLEMS,
): OrganizationActionState<Field, Values> {
  const fieldErrors =
    messages && problemFieldErrors(problem, refusedMessages(messages), fields);
  if (fieldErrors) return { values, fieldErrors };
  const formError = problemMessage(problem, problems);
  return problemCode(problem) === 'email_unverified'
    ? { values, formError, unverified: true }
    : { values, formError };
}

/**
 * Where an action of the area of an organization ends: `path`, a page of
 * the area, rendered again with its layout. The header and the tabs show
 * the name and the role of who sees it, which the action may have changed,
 * or which changed since the page opened; the layout does not render again
 * on its own.
 */
export function redirectToArea(path: Route): never {
  refresh();
  redirect(path);
}

/**
 * What an action that answers its form does when the API refused it with
 * `forbidden`: the role changed since the page opened, and the area shows
 * again with the role of now, with the refusal in its notice. The form
 * that would tell it may be gone for that role.
 */
export function redirectIfForbidden(
  organizationId: string,
  problem: Problem | undefined,
): void {
  if (problemCode(problem) === 'forbidden') {
    redirectToArea(actionRefusedPath(organizationId, 'general', 'forbidden'));
  }
}
