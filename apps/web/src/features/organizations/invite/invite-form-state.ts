import type { FieldMessages } from '@/lib/form/form-state';
import type { Invitation } from '../organization';
import type { OrganizationActionState } from '../organization-problems';

/** The fields of the form the browser checks: the role is a list. */
export const INVITE_FIELDS = ['email'] as const;
export type InviteField = (typeof INVITE_FIELDS)[number];

/** The label of each field, for the links of the alert. */
export const INVITE_LABELS = { email: 'Email' } satisfies Record<
  InviteField,
  string
>;

/** The limit of the API, which the attribute of the input repeats. */
export const INVITE_LIMITS = { email: { maxLength: 254 } };

export const INVITE_MESSAGES = {
  email: { missing: 'Informe o email', invalid: 'Informe um email válido' },
} satisfies Record<InviteField, FieldMessages>;

export type InviteValues = { email: string; role: Invitation['role'] };

/** The tabs the dialog of the invitation opens from: the notice shows in it. */
export type { InviteTab } from '@/lib/navigation';

/**
 * What the Server Action of the invitation gives back to the dialog: the
 * errors of a refusal. A success redirects instead.
 */
export type InviteFormState = OrganizationActionState<
  InviteField,
  InviteValues
>;

export const INITIAL_INVITE_STATE: InviteFormState = {
  values: { email: '', role: 'member' },
};
