import type { Crumb } from '@/components/layout/page-bar';
import type { SearchParams } from '@/lib/search-params';
import { taskPath } from './task';

/** The page of the task of `id` with its form: `?edit=1`. */
export const taskEditPath = (id: string) => `${taskPath(id)}?edit=1` as const;

/**
 * Whether the query of the page of a task asks for its form: only with
 * `edit=1`; any other value, or none, shows the task to read.
 */
export const isEditing = (query: Awaited<SearchParams>) => query.edit === '1';

/**
 * The breadcrumb of a page of the tasks: the list, then the page of
 * `label`, as a task by its title; only the list on the list itself. On
 * the phone, a page below the list goes back to it by "Voltar às tarefas".
 */
export function taskCrumbs(label?: string): Crumb[] {
  return label === undefined
    ? [{ label: 'Tarefas' }]
    : [
        { label: 'Tarefas', href: '/tasks', back: 'Voltar às tarefas' },
        { label },
      ];
}
