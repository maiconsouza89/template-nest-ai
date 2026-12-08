/** The text of a field of a form, or empty when it is not text. */
export function textOf(formData: FormData, field: string): string {
  const value = formData.get(field);
  return typeof value === 'string' ? value : '';
}
