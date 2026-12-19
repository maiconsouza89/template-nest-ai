/**
 * A person: an account, by its email and its name, `null` for one without,
 * and the URL of its photo, if it has one.
 */
export interface PersonAccount {
  email: string;
  name: string | null;
  photoUrl?: string | null;
}

/** What the pages show in place of a person whose account was deleted. */
export const DELETED_ACCOUNT = 'Conta excluída';

/**
 * The name of a person as the pages show it: "Sem nome" without one, never
 * the email in its place.
 */
export const personName = ({ name }: PersonAccount) => name ?? 'Sem nome';
