import type { components } from '@/lib/api/schema';

/** A task of an organization. */
export type Task = components['schemas']['TaskResponse'];

export type TaskStatus = Task['status'];

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'A fazer',
  doing: 'Em andamento',
  done: 'Concluída',
};

/** Every status of a task, in the order of the work. */
export const TASK_STATUSES = Object.keys(STATUS_LABELS) as TaskStatus[];

/** The status of a task, as the pages show it. */
export const statusLabel = (status: TaskStatus) => STATUS_LABELS[status];

const DATE_TIME = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Sao_Paulo',
});

/** The parts of a date and time of the API, as they are in Brazil. */
function partsOf(iso: string) {
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const { type, value } of DATE_TIME.formatToParts(new Date(iso))) {
    parts[type] = value;
  }
  return parts;
}

type Parts = ReturnType<typeof partsOf>;

/** The date of the parts: `dd/mm/aaaa`. */
const dateOf = ({ day, month, year }: Parts) => `${day}/${month}/${year}`;

/** A date and time of the API, as they are in Brazil: `dd/mm/aaaa hh:mm`. */
export function formatDateTime(iso: string): string {
  // By its parts: between the date and the time, the locale puts a comma.
  const parts = partsOf(iso);
  return `${dateOf(parts)} ${parts.hour}:${parts.minute}`;
}

/** The date of an instant of the API, as it is in Brazil: `dd/mm/aaaa`. */
export const formatDate = (iso: string) => dateOf(partsOf(iso));

/**
 * The due date of a task, as the pages show it: only `dd/mm/aaaa` at 23:59
 * in Brasília, the due date without a time; `dd/mm/aaaa hh:mm` otherwise.
 */
export function formatDue(iso: string): string {
  const parts = partsOf(iso);
  const { hour, minute } = parts;
  const date = dateOf(parts);
  return hour === '23' && minute === '59' ? date : `${date} ${hour}:${minute}`;
}

/**
 * Whether the due date of the task passed at `now`, the instant the server
 * builds the page, and the task is not done. Due at `now` is not overdue.
 */
export const isOverdue = (
  { dueAt, status }: Pick<Task, 'dueAt' | 'status'>,
  now: Date,
) =>
  dueAt !== null &&
  status !== 'done' &&
  new Date(dueAt).getTime() < now.getTime();

/** The page of the task of `id`. */
export const taskPath = (id: string) =>
  `/tasks/${encodeURIComponent(id)}` as const;
