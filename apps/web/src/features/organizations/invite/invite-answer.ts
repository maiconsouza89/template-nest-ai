import { type Problem, problemCode } from '@/lib/api/problems';
import { ORGANIZATION_PROBLEMS, refusedState } from '../organization-problems';
import {
  INVITE_FIELDS,
  INVITE_MESSAGES,
  type InviteFormState,
  type InviteValues,
} from './invite-form-state';

/**
 * What the dialog shows of the refusal of the API of the invitation of
 * `values`, with what was sent still in it: the email of a member, under
 * its field; or the refusal. Not a success, which redirects, nor the 401,
 * which ends the session first.
 */
export function inviteAnswerState(
  problem: Problem | undefined,
  values: InviteValues,
): InviteFormState {
  if (problemCode(problem) === 'already_member') {
    return {
      values,
      fieldErrors: { email: ORGANIZATION_PROBLEMS.already_member },
    };
  }
  return refusedState(problem, values, INVITE_MESSAGES, INVITE_FIELDS);
}
