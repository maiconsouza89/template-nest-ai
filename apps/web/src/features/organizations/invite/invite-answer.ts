import type { ApiAnswer } from '@/lib/api/answer';
import { problemCode } from '@/lib/api/problems';
import { refusedMessages } from '@/lib/form/form-state';
import type { Invitation } from '../organization';
import { ORGANIZATION_PROBLEMS, refusedState } from '../organization-problems';
import {
  INVITE_FIELDS,
  INVITE_MESSAGES,
  type InviteFormState,
  type InviteValues,
} from './invite-form-state';

/**
 * What the form shows of the answer of the API to the invitation of
 * `values`: the success, with the email cleared for the next one; the
 * email of a member, under its field; or the refusal. Not the 401, which
 * ends the session first.
 */
export function inviteAnswerState(
  answer: ApiAnswer<Invitation>,
  values: InviteValues,
): InviteFormState {
  if (answer.ok) {
    return {
      values: { email: '', role: values.role },
      success: `Convite enviado para ${answer.data.email}`,
    };
  }
  if (problemCode(answer.problem) === 'already_member') {
    return {
      values,
      fieldErrors: { email: ORGANIZATION_PROBLEMS.already_member },
    };
  }
  return refusedState(
    answer.problem,
    values,
    refusedMessages(INVITE_MESSAGES),
    INVITE_FIELDS,
  );
}
