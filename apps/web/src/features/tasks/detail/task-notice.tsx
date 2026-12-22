import { CircleAlertIcon } from 'lucide-react';
import { NoticeToast } from '@/components/feedback/notice-toast';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { type Problem, problemMessage } from '@/lib/api/problems';
import {
  TASK_ACTION_REFUSED_NOTICE,
  TASK_CREATED_NOTICE,
  TASK_SAVED_NOTICE,
} from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';
import { TASK_PROBLEMS } from '../task-problems';

type Query = Awaited<SearchParams>;

/** A success the page tells: its text, and the query it is made of. */
interface Notice {
  text: string;
  params: string[];
}

/**
 * What the page of a task tells after an action redirected to it, by the
 * name of the notice (`?notice=<name>`): the text of it, made of the rest
 * of the query, or `null` when something is missing. The name and the path
 * of each are in `@/lib/navigation`, in the group of this page; a new one
 * goes at the end.
 */
const NOTICES: Record<string, (query: Query) => Notice | null> = {
  // The title is of the query: only text.
  [TASK_CREATED_NOTICE]: ({ title }) =>
    typeof title === 'string' && title
      ? { text: `Tarefa ${title} criada`, params: ['notice', 'title'] }
      : null,
  [TASK_SAVED_NOTICE]: () => ({ text: 'Tarefa salva', params: ['notice'] }),
};

/** The notice of the query of the page, if any. */
export function noticeOf(query: Query): Notice | null {
  const name = query.notice;
  // Own keys only: a name such as `constructor` is not a notice.
  return typeof name === 'string' && Object.hasOwn(NOTICES, name)
    ? NOTICES[name](query)
    : null;
}

/**
 * Why the API refused a confirmed action, when the query tells it: the text
 * of the code of its problem, the generic one without a code.
 */
export function refusalOf(query: Query): string | null {
  if (query.notice !== TASK_ACTION_REFUSED_NOTICE) return null;
  const code = typeof query.problem === 'string' ? query.problem : undefined;
  // Only the code goes in the query: the `detail` of the API never shows.
  const problem = code ? ({ type: `/problems/${code}` } as Problem) : undefined;
  return problemMessage(problem, TASK_PROBLEMS);
}

/**
 * What the page tells after an action that redirected to it: its success,
 * as a toast, or why the API refused it, in an alert. The rest of the page
 * shows the state of now.
 */
export async function TaskNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = await searchParams;
  const refusal = refusalOf(query);
  if (refusal) {
    return (
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>{refusal}</AlertTitle>
      </Alert>
    );
  }
  const notice = noticeOf(query);
  return notice && <NoticeToast message={notice.text} params={notice.params} />;
}
