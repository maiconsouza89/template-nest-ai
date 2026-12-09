import type { FieldMessages } from '@/lib/form/form-state';
import type { OrganizationActionState } from '../organization-problems';

/** The fields of the form that renames an organization. */
export const RENAME_FIELDS = ['name'] as const;
export type RenameField = (typeof RENAME_FIELDS)[number];

export const RENAME_LABELS = {
  name: 'Nome',
} satisfies Record<RenameField, string>;

/**
 * The limit of the API, which the attribute of the input repeats: the rules
 * are its own, in `apps/api/src/organizations/organizations.schemas.ts`.
 */
export const RENAME_LIMITS = {
  name: { maxLength: 100 },
} satisfies Record<RenameField, { maxLength: number }>;

// The ones of the organization of the sign-up: the same rules in the API.
export const RENAME_MESSAGES = {
  name: {
    missing: 'Informe o nome da organização',
    invalid: 'Use um nome de 1 a 100 caracteres',
  },
} satisfies Record<RenameField, FieldMessages>;

export type RenameFormState = OrganizationActionState<
  RenameField,
  { name: string }
>;

export const RENAMED = 'Nome da organização alterado';

/** The form before an answer: the name the organization has. */
export const initialRenameState = (name: string): RenameFormState => ({
  values: { name },
});
