import { GENERIC_FIELD_ERROR } from '@/lib/api/problems';
import type { FieldMessages } from '@/lib/form/form-state';

// The fields of the form of a task, the same in the forms that create and
// edit one: the same rules in the API. The browser imports this file: no
// Zod, and nothing of the server.

export const TASK_FIELDS = [
  'title',
  'description',
  'status',
  'assigneeId',
  'dueAt',
] as const;
export type TaskField = (typeof TASK_FIELDS)[number];

/** The fields a task may not have: the form may send them empty. */
export const TASK_OPTIONAL_FIELDS = [
  'description',
  'assigneeId',
  'dueAt',
] as const satisfies readonly TaskField[];

/**
 * What the form that edits a task sends, each field as its text, the due
 * date as the value of a `datetime-local`. Leaves in 06-web-tarefa, when
 * that form takes the fields of `form/`.
 */
export type TaskValues = Record<Exclude<TaskField, 'assigneeId'>, string>;

/**
 * What the form of a task sends, each field as its text: the due date in
 * two controls, the day (`aaaa-mm-dd`) and the time (`hh:mm`), the time
 * optional. `assigneeId` is empty for no assignee.
 */
export type TaskFormValues = Record<
  Exclude<TaskField, 'dueAt'> | 'dueDate' | 'dueTime',
  string
>;

export const TASK_LABELS = {
  title: 'Título',
  description: 'Descrição',
  status: 'Status',
  assigneeId: 'Responsável',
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

/** What the field of the assignee shows of one that is not a member. */
export const NOT_A_MEMBER = 'Escolha um membro da organização';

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
  assigneeId: { missing: NOT_A_MEMBER, invalid: NOT_A_MEMBER },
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

// The time of a due date with no time: the end of the day in Brasília.
const END_OF_DAY = '23:59';

/** The instant of `local`, a date and time read as the clock of Brasília. */
function instantOf(local: string): string | undefined {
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
 * What the API takes as `dueAt`, read as the clock of Brasília: of the day
 * `date` (`aaaa-mm-dd`) at `time` (`hh:mm`), or at 23:59 with no time.
 * `undefined` with no day, even with a time, and for what is not a date.
 *
 * With only `local`, the value of a `datetime-local`: the form that edits
 * a task, until 06-web-tarefa, when this form leaves.
 */
export function toDueAt(date: string, time?: string): string | undefined {
  if (time === undefined) return instantOf(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return undefined;
  return instantOf(`${date}T${time === '' ? END_OF_DAY : time}`);
}

/**
 * The day and the time of the controls of a due date of the API, as the
 * clock of Brasília: the time empty at 23:59, the end of the day. Both
 * empty for what is not a date.
 */
export function toDueInputs(iso: string): { date: string; time: string } {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) return { date: '', time: '' };
  const clock = new Date(clockOf(instant)).toISOString();
  const time = clock.slice(11, TO_MINUTES);
  return {
    date: clock.slice(0, 10),
    time: time === END_OF_DAY ? '' : time,
  };
}

/**
 * The value of a `datetime-local` for a date and time of the API, as the
 * clock of Brasília: up to the minutes, or to the seconds when it has
 * some, for a save not to lose them. Empty for what is not one. Of the
 * form that edits a task: leaves in 06-web-tarefa.
 */
export function toLocalInput(iso: string): string {
  const instant = Date.parse(iso);
  if (Number.isNaN(instant)) return '';
  const clock = new Date(clockOf(instant)).toISOString();
  return clock.slice(0, clock.endsWith(':00.000Z') ? TO_MINUTES : TO_SECONDS);
}
