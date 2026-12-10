import { CircleCheckIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { TASK_CREATED_NOTICE } from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';

type Query = Awaited<SearchParams>;

/**
 * What the page of a task tells after an action redirected to it, by the
 * name of the notice (`?notice=<name>`): the text of it, made of the rest
 * of the query, or `null` when something is missing. The name and the path
 * of each are in `@/lib/navigation`, in the group of this page; a new one
 * goes at the end.
 */
const NOTICES: Record<string, (query: Query) => string | null> = {
  // The title is of the query: only text.
  [TASK_CREATED_NOTICE]: ({ title }) =>
    typeof title === 'string' && title ? `Tarefa ${title} criada` : null,
};

/** The text of the notice of the query of the page, if any. */
export function noticeOf(query: Query): string | null {
  const name = query.notice;
  // Own keys only: a name such as `constructor` is not a notice.
  return typeof name === 'string' && Object.hasOwn(NOTICES, name)
    ? NOTICES[name](query)
    : null;
}

/**
 * The alert of the page after an action that redirected to it. The rest of
 * the page shows the state of now.
 */
export async function TaskNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const text = noticeOf(await searchParams);
  if (!text) return null;
  return (
    <Alert role="status">
      <CircleCheckIcon />
      <AlertTitle>{text}</AlertTitle>
    </Alert>
  );
}
