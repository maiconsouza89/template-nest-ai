/**
 * The `LIKE`/`ILIKE` pattern that finds `text` anywhere in a value: its `%`,
 * `_` and `\` match themselves, not any text, any character or an escape.
 */
export function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}
