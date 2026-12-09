import type { NameField } from '../organization-name';
import {
  ORGANIZATION_PROBLEMS,
  type OrganizationActionState,
} from '../organization-problems';

export type CreateFormState = OrganizationActionState<
  NameField,
  { name: string }
>;

/** The form before an answer: no name yet. */
export const initialCreateState: CreateFormState = { values: { name: '' } };

// The creation is not a change of an organization: its own text for the
// email not verified.
export const CREATE_PROBLEMS = {
  ...ORGANIZATION_PROBLEMS,
  email_unverified: 'Confirme seu email para criar uma organização.',
};
