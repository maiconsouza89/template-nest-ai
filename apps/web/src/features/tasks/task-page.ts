import type { SearchParams } from '@/lib/search-params';
import { taskPath } from './task';

/** The page of the task of `id` with its form: `?edit=1`. */
export const taskEditPath = (id: string) => `${taskPath(id)}?edit=1` as const;

/**
 * Whether the query of the page of a task asks for its form: only with
 * `edit=1`; any other value, or none, shows the task to read.
 */
export const isEditing = (query: Awaited<SearchParams>) => query.edit === '1';
