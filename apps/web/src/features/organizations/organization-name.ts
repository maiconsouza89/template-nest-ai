import type { FieldMessages } from '@/lib/form/form-state';

// The field of the name of an organization, the same in the forms that
// create and rename one: the same rules in the API.

export const NAME_FIELDS = ['name'] as const;
export type NameField = (typeof NAME_FIELDS)[number];

export const NAME_LABELS = {
  name: 'Nome',
} satisfies Record<NameField, string>;

/**
 * The limit of the API, which the attribute of the input repeats: the rules
 * are its own, in `apps/api/src/organizations/organizations.schemas.ts`.
 */
export const NAME_LIMITS = {
  name: { maxLength: 100 },
} satisfies Record<NameField, { maxLength: number }>;

// The ones of the forms that create and rename one: the same rules in the
// API.
export const NAME_MESSAGES = {
  name: {
    missing: 'Informe o nome da organização',
    invalid: 'Use um nome de 1 a 100 caracteres',
  },
} satisfies Record<NameField, FieldMessages>;
