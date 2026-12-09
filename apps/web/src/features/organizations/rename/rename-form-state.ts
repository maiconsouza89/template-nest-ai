import type { NameField } from '../organization-name';
import type { OrganizationActionState } from '../organization-problems';

export type RenameFormState = OrganizationActionState<
  NameField,
  { name: string }
>;

export const RENAMED = 'Nome da organização alterado';

/** The form before an answer: the name the organization has. */
export const initialRenameState = (name: string): RenameFormState => ({
  values: { name },
});
