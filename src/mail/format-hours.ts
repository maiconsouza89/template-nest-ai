/** A number of hours as the emails say it, in Portuguese: `1 hora`, `24 horas`. */
export function formatHours(hours: number): string {
  return hours === 1 ? '1 hora' : `${hours} horas`;
}
