'use server';

import { redirect } from 'next/navigation';
import {
  type Problem,
  problemCode,
  problemFieldErrors,
  problemMessage,
} from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { type FieldMessages, refusedMessages } from '@/lib/form/form-state';
import {
  type GettingStartedStep,
  gettingStartedPath,
  taskCreatedPath,
} from '@/lib/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { createTask } from './create-task.api';
import { inviteMember } from './invite.api';
import { type ParsedEmails, parseEmails } from './parse-emails';
import { renameOrganization } from './rename-organization.api';
import {
  type InvitationRole,
  type InvitationsStepState,
  INVITATIONS_STEP_MESSAGES,
  invalidEmailsMessage,
  notInvitedMessage,
  ORGANIZATION_STEP_FIELDS,
  ORGANIZATION_STEP_MESSAGES,
  ORGANIZATION_STEP_PROBLEMS,
  type OrganizationStepState,
  type StepState,
  TASK_STEP_FIELDS,
  TASK_STEP_MESSAGES,
  TASK_STEP_PROBLEMS,
  type TaskStepState,
  TOO_MANY_EMAILS,
} from './step-fields';

/**
 * The client of the API for the session, or the login, which comes back to
 * the step `step`.
 */
async function apiFor(step: GettingStartedStep) {
  const api = await getAuthenticatedApi();
  return api ?? redirect(loginPath(gettingStartedPath(step)));
}

/**
 * What a step does when the API refused its call: on a 401, the session
 * ended, and the login comes back to the step; on a `forbidden`, the role
 * changed since the page opened, and the start shows what it may do now.
 */
async function leaveOnRefusal(
  step: GettingStartedStep,
  answer: { status?: number; problem?: Problem },
): Promise<void> {
  if (answer.status === 401) await endRefusedSession(gettingStartedPath(step));
  if (problemCode(answer.problem) === 'forbidden') redirect('/');
}

/**
 * What a step shows of another refusal of the API: the errors of `fields`
 * of a `validation_error`, or else the error of the form, with the link to
 * the account when its email is not verified.
 */
function refusedState<Field extends string, Values>(
  problem: Problem | undefined,
  values: Values,
  messages: Record<Field, FieldMessages>,
  fields: readonly Field[],
  problems: Record<string, string>,
): StepState<Field, Values> {
  const fieldErrors = problemFieldErrors(
    problem,
    refusedMessages(messages),
    fields,
  );
  if (fieldErrors) return { values, fieldErrors };
  const formError = problemMessage(problem, problems);
  return problemCode(problem) === 'email_unverified'
    ? { values, formError, unverified: true }
    : { values, formError };
}

/**
 * The step Organização: renames the organization of the form, with the
 * rules of the tab General, and goes to the step Convites.
 */
export async function organizationStepAction(
  _previous: OrganizationStepState,
  formData: FormData,
): Promise<OrganizationStepState> {
  const organizationId = textOf(formData, 'organizationId');
  const name = textOf(formData, 'name');
  const values = { name };
  // Only what stops a call that cannot work: the rules are of the API.
  if (name.trim() === '') {
    return {
      values,
      fieldErrors: { name: ORGANIZATION_STEP_MESSAGES.name.missing },
    };
  }

  const api = await apiFor('organization');
  const answer = await renameOrganization(api, organizationId, name);
  if (!answer.ok) {
    await leaveOnRefusal('organization', answer);
    return refusedState(
      answer.problem,
      values,
      ORGANIZATION_STEP_MESSAGES,
      ORGANIZATION_STEP_FIELDS,
      ORGANIZATION_STEP_PROBLEMS,
    );
  }
  redirect(gettingStartedPath('invitations'));
}

/** What the field Emails tells before any invitation is sent, if anything. */
function emailsFieldError({
  emails,
  invalid,
  tooMany,
}: ParsedEmails): string | undefined {
  if (emails.length === 0) return INVITATIONS_STEP_MESSAGES.emails.missing;
  if (tooMany) return TOO_MANY_EMAILS;
  if (invalid.length > 0) return invalidEmailsMessage(invalid);
  return undefined;
}

/**
 * Whether the API refused an invitation for its email alone, as one of a
 * member: the next emails may still be invited.
 */
function isOfTheEmail(problem: Problem | undefined): boolean {
  const code = problemCode(problem);
  return code === 'already_member' || code === 'validation_error';
}

/**
 * The step Convites: checks every email of the field before inviting any,
 * then invites each, one after the other, as the dialog Convidar does one,
 * and goes to the step Primeira tarefa. The ones the API refuses stay in
 * the field, with why; the ones it invited stay invited.
 */
export async function invitationsStepAction(
  _previous: InvitationsStepState,
  formData: FormData,
): Promise<InvitationsStepState> {
  const organizationId = textOf(formData, 'organizationId');
  // A list of the form: anything else was not sent by it.
  const role: InvitationRole =
    textOf(formData, 'role') === 'admin' ? 'admin' : 'member';
  const values = { emails: textOf(formData, 'emails'), role };
  const parsed = parseEmails(values.emails);
  const fieldError = emailsFieldError(parsed);
  if (fieldError) return { values, fieldErrors: { emails: fieldError } };
  const { emails } = parsed;

  const api = await apiFor('invitations');
  const notInvited: string[] = [];
  let problem: Problem | undefined;
  for (const [index, email] of emails.entries()) {
    const answer = await inviteMember(api, organizationId, email, role);
    if (answer.ok) continue;
    await leaveOnRefusal('invitations', answer);
    problem ??= answer.problem;
    if (isOfTheEmail(answer.problem)) {
      notInvited.push(email);
      continue;
    }
    // A refusal the next emails would meet too, as the email server down:
    // none of them is sent, and each could wait for the timeout.
    notInvited.push(...emails.slice(index));
    break;
  }
  if (notInvited.length === 0) redirect(gettingStartedPath('task'));

  return {
    ...refusedState(
      problem,
      { emails: notInvited.join(', '), role },
      INVITATIONS_STEP_MESSAGES,
      // An error of the API on an email is not of the field, which holds
      // several: the alert tells it, and the field which ones.
      [],
      ORGANIZATION_STEP_PROBLEMS,
    ),
    notInvited: notInvitedMessage(notInvited),
  };
}

/**
 * The step Primeira tarefa: creates a task of the title in the active
 * organization, with the rules of the creation of a task, and goes to its
 * page, telling it was created.
 */
export async function taskStepAction(
  _previous: TaskStepState,
  formData: FormData,
): Promise<TaskStepState> {
  const title = textOf(formData, 'title');
  const values = { title };
  // Only what stops a call that cannot work: the rules are of the API.
  if (title.trim() === '') {
    return {
      values,
      fieldErrors: { title: TASK_STEP_MESSAGES.title.missing },
    };
  }

  const api = await apiFor('task');
  // The organization is the active one, never one of the form.
  const active = await readActiveOrganization();
  if (active.status === 'signed-out') {
    await endRefusedSession(gettingStartedPath('task'));
  }
  if (active.status === 'none' || active.status === 'choose') redirect('/');
  if (active.status !== 'active') {
    return { values, formError: problemMessage(undefined) };
  }

  const answer = await createTask(api, active.organization.id, title);
  if (!answer.ok) {
    await leaveOnRefusal('task', answer);
    if (problemCode(answer.problem) === 'task_title_taken') {
      return {
        values,
        fieldErrors: { title: TASK_STEP_PROBLEMS.task_title_taken },
      };
    }
    return refusedState(
      answer.problem,
      values,
      TASK_STEP_MESSAGES,
      TASK_STEP_FIELDS,
      TASK_STEP_PROBLEMS,
    );
  }
  redirect(taskCreatedPath(answer.data.id, answer.data.title));
}
