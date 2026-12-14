/**
 * The letters of the avatar of the organization of `name`: its first two,
 * without the spaces at the ends, in upper case. By code point: an emoji
 * is not cut in half.
 */
export function organizationInitials(name: string): string {
  return Array.from(name.trim()).slice(0, 2).join('').toUpperCase();
}
