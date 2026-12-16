import type { OrganizationActionState } from '../organization-problems';

/**
 * What the Server Action of a dialog of a member gives back to it: the
 * error of the refusal, if any. A success redirects instead.
 */
export type MemberActionState = OrganizationActionState<never, object>;

/** The dialog before an answer: no error. */
export const INITIAL_MEMBER_ACTION_STATE: MemberActionState = { values: {} };
