import type { PersonAccount } from './person-account';

/** The first two letters of `text`, by code point: an emoji is not cut in half. */
const firstTwo = (text: string) => Array.from(text).slice(0, 2).join('');

/**
 * The two letters of the avatar of a person, in upper case. A name of one
 * word gives its first two letters; of more, the initials of the first and
 * of the last word. Without a name, the first two letters of the email.
 */
export function personInitials({ name, email }: PersonAccount): string {
  const words = name?.split(/\s+/).filter(Boolean) ?? [];
  if (words.length === 0) return firstTwo(email).toUpperCase();
  if (words.length === 1) return firstTwo(words[0]).toUpperCase();
  const [first] = Array.from(words[0]);
  const [last] = Array.from(words[words.length - 1]);
  return `${first}${last}`.toUpperCase();
}
