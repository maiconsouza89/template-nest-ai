import { TASK_DELETED_NOTICE, TASK_GONE_NOTICE } from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';
import { TASK_PROBLEMS } from '../task-problems';

/** What the list tells after a confirmed action redirected to it. */
export interface TaskListNotice {
  variant: 'success' | 'error';
  text: string;
}

/**
 * The notice of the query of the list, or `null` without one it knows, or
 * without what it needs. The title comes from the query: it shows only as
 * text.
 */
export function taskListNoticeOf(
  query: Awaited<SearchParams>,
): TaskListNotice | null {
  const { notice, title } = query;
  if (notice === TASK_DELETED_NOTICE) {
    return typeof title === 'string' && title
      ? { variant: 'success', text: `Tarefa ${title} excluída` }
      : null;
  }
  return notice === TASK_GONE_NOTICE
    ? { variant: 'error', text: TASK_PROBLEMS.task_not_found }
    : null;
}
