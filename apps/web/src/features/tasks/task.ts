import type { Route } from 'next';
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

/** A date and time of the API, as they are in Brazil: `dd/mm/aaaa hh:mm`. */
export function formatDateTime(iso: string): string {
  // By its parts: between the date and the time, the locale puts a comma.
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const { type, value } of DATE_TIME.formatToParts(new Date(iso))) {
    parts[type] = value;
  }
  const { day, month, year, hour, minute } = parts;
  return `${day}/${month}/${year} ${hour}:${minute}`;
}

/** The page of the task of `id`. */
export const taskPath = (id: string) =>
  `/tasks/${encodeURIComponent(id)}` as Route;
