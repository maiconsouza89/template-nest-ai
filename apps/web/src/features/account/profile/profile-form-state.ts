import { ACCOUNT_NAME_MESSAGES } from '@/lib/form/account-name';
import type { FieldMessages, FormState } from '@/lib/form/form-state';

/** The fields of the form of the profile. */
export const PROFILE_FIELDS = ['name'] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];

/** The label of each field, for the links of the alert. */
export const PROFILE_LABELS = {
  name: 'Nome',
} satisfies Record<ProfileField, string>;

export const PROFILE_MESSAGES = {
  name: ACCOUNT_NAME_MESSAGES,
} satisfies Record<ProfileField, FieldMessages>;

export type ProfileFormState = FormState<ProfileField, { name: string }>;

/** The form before an answer: the name the account has, empty without one. */
export const initialProfileState = (name: string): ProfileFormState => ({
  values: { name },
});
