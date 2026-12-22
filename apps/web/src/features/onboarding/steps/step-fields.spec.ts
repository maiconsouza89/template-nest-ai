// The copies of this flow stay the texts and limits of the forms they come
// from: a test may import another feature.
import { roleBadgeLabel } from '../../organizations/organization';
import {
  NAME_LIMITS,
  NAME_MESSAGES,
} from '../../organizations/organization-name';
import { ORGANIZATION_PROBLEMS } from '../../organizations/organization-problems';
import { INVITE_LIMITS } from '../../organizations/invite/invite-form-state';
import { TASK_LIMITS, TASK_MESSAGES } from '../../tasks/task-fields';
import { TASK_PROBLEMS } from '../../tasks/task-problems';
import {
  EMAIL_MAX_LENGTH,
  INVITATION_ROLE_LABELS,
  INVITATION_ROLES,
  invalidEmailsMessage,
  notInvitedMessage,
  ORGANIZATION_STEP_LIMITS,
  ORGANIZATION_STEP_MESSAGES,
  ORGANIZATION_STEP_PROBLEMS,
  TASK_STEP_LIMITS,
  TASK_STEP_MESSAGES,
  TASK_STEP_PROBLEMS,
  TOO_MANY_EMAILS,
} from './step-fields';

describe('the fields of the steps', () => {
  it('rename with the limit and the messages of the name of an organization', () => {
    expect(ORGANIZATION_STEP_LIMITS).toEqual(NAME_LIMITS);
    expect(ORGANIZATION_STEP_MESSAGES).toEqual(NAME_MESSAGES);
  });

  it('invite with the limit of an email and the roles of the dialog', () => {
    expect(EMAIL_MAX_LENGTH).toBe(INVITE_LIMITS.email.maxLength);
    for (const role of INVITATION_ROLES) {
      expect(INVITATION_ROLE_LABELS[role]).toBe(roleBadgeLabel(role));
    }
  });

  it('create a task with the limit and the messages of its title', () => {
    expect(TASK_STEP_LIMITS.title).toEqual(TASK_LIMITS.title);
    expect(TASK_STEP_MESSAGES.title).toEqual(TASK_MESSAGES.title);
  });

  it('tell the refusals of the API as the forms they come from', () => {
    expect(ORGANIZATION_PROBLEMS).toMatchObject(ORGANIZATION_STEP_PROBLEMS);
    expect(TASK_PROBLEMS).toMatchObject(TASK_STEP_PROBLEMS);
  });

  it('have the new messages of the spec', () => {
    expect(TOO_MANY_EMAILS).toBe('Convide até 10 pessoas de cada vez');
    expect(invalidEmailsMessage(['carla@'])).toBe('Confira os emails: carla@');
    expect(invalidEmailsMessage(['carla@', 'bruno'])).toBe(
      'Confira os emails: carla@, bruno',
    );
    expect(notInvitedMessage(['bia@example.com'])).toBe(
      'Não foi possível convidar: bia@example.com',
    );
  });
});
