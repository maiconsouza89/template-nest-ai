import { type PersonAccount, personName } from './person-account';

/**
 * The choice of the account of `id` in a field of people: the name, or
 * "Sem nome", with the email below it, which tells two of the same name
 * apart.
 */
export const personOption = (person: PersonAccount & { id: string }) => ({
  value: person.id,
  label: personName(person),
  description: person.email,
});
