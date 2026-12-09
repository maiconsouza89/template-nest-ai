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

/** What the Server Action of the invitation gives back to the form. */
export type InviteFormState = OrganizationActionState<
  InviteField,
  InviteValues
>;

export const INITIAL_INVITE_STATE: InviteFormState = {
  values: { email: '', role: 'member' },
};
