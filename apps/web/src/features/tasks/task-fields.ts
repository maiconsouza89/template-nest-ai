import { GENERIC_FIELD_ERROR } from '@/lib/api/problems';
import type { FieldMessages } from '@/lib/form/form-state';

// The fields of the form of a task, the same in the forms that create and
// edit one: the same rules in the API. The browser imports this file: no
// Zod, and nothing of the server.

export const TASK_FIELDS = ['title', 'description', 'status', 'dueAt'] as const;
export type TaskField = (typeof TASK_FIELDS)[number];

/** The fields a task may not have: the form may send them empty. */
export const TASK_OPTIONAL_FIELDS = [
  'description',
  'dueAt',
] as const satisfies readonly TaskField[];

/** What the form of a task sends, each field as its text. */
export type TaskValues = Record<TaskField, string>;

export const TASK_LABELS = {
  title: 'Título',
  description: 'Descrição',
  status: 'Status',
  dueAt: 'Prazo',
} satisfies Record<TaskField, string>;

/**
 * The limits of the API, which the attributes of the fields repeat: the
 * rules are its own, in `apps/api/src/tasks/tasks.schemas.ts`.
 */
export const TASK_LIMITS = {
  title: { maxLength: 200 },
  description: { maxLength: 2000 },
} satisfies Partial<Record<TaskField, { maxLength: number }>>;

/** What the field of the title shows when another task has it. */
export const TITLE_TAKEN =
  'Já existe uma tarefa com este título na organização';

// `missing` of the description and of the due date: the form may leave
// them empty, but the API does not erase the ones a task already has.
export const TASK_MESSAGES = {
  title: {
    missing: 'Informe o título da tarefa',
    invalid: 'Use um título de 1 a 200 caracteres',
  },
  description: {
    missing: 'A descrição gravada não pode ser apagada',
    invalid: 'Use uma descrição de até 2000 caracteres',
  },
  // A `<select>` only sends one of its options: no text of its own.
  status: { missing: GENERIC_FIELD_ERROR },
  dueAt: {
    missing: 'O prazo gravado não pode ser apagado',
    invalid: 'Informe um prazo válido',
  },
} satisfies Record<TaskField, FieldMessages>;

// The due date is typed and shown as the clock of Brasília, whatever the
// time zone of the server: a `datetime-local` has none.
const BRASILIA = new Intl.DateTimeFormat('en-US', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Sao_Paulo',
});

// The value of a `datetime-local`, with the seconds some browsers send.
const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/;
// Up to the minutes, `2026-12-24T09:00`, and up to the seconds.
const TO_MINUTES = 16;
const TO_SECONDS = 19;

/** The clock of Brasília at `instant`, as the instant UTC shows the same. */
function clockOf(instant: number): number {
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const { type, value } of BRASILIA.formatToParts(instant)) {
    parts[type] = value;
  }
  const { year = '', month, day, hour, minute, second } = parts;
  return Date.parse(
    `${year.padStart(4, '0')}-${month}-${day}T${hour}:${minute}:${second}Z`,
  );
}

/**
 * The instant of the value of a `datetime-local`, read as the clock of
 * Brasília: what the API takes as `dueAt`. `undefined` for an empty value
 * and for one that is not a date and time.
 */
export function toDueAt(local: string): string | undefined {
  if (!LOCAL.test(local)) return undefined;
  const clock = Date.parse(`${local}Z`);
  // A day the month does not have rolls over to the next: not a date.
  if (
    Number.isNaN(clock) ||
    new Date(clock).toISOString().slice(0, TO_MINUTES) !==
      local.slice(0, TO_MINUTES)
  ) {
    return undefined;
  }
  // The offset is the one of the instant, not of the clock: the second
  // pass corrects the first near a change of the offset.
  let instant = clock;
  for (let pass = 0; pass < 2; pass += 1) {
    instant = clock - (clockOf(instant) - instant);
  }
  return new Date(instant).toISOString();
}

/**
 * The value of a `datetime-local` for a date and time of the API, as the
 * clock of Brasília: up to the minutes, or to the seconds when it has
 * some, for a save not to lose them. Empty for what is not one.
 */
export function toLocalInput(iso: string): string {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) return '';
  const clock = new Date(clockOf(instant)).toISOString();
  return clock.slice(0, clock.endsWith(':00.000Z') ? TO_MINUTES : TO_SECONDS);
}
