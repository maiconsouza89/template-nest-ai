import type { Route } from 'next';
import Link from 'next/link';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { buttonVariants } from '@/components/ui/button';
import type { SearchParams } from '@/lib/search-params';
import { type Task, taskPath } from '../task';
import { deleteTaskAction } from './actions';

const HEADING_ID = 'delete-task';

/**
 * The section of deleting the task: the link that asks for it, or, when the
 * URL has `?delete=1`, the step that confirms it.
 */
export async function DeleteTask({
  task,
  searchParams,
}: {
  task: Task;
  searchParams: SearchParams;
}) {
  const asking = (await searchParams).delete === '1';
  const page = taskPath(task.id) as Route;

  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-4">
      <h2 id={HEADING_ID} className="text-xl font-semibold">
        Excluir tarefa
      </h2>
      {asking ? (
        <ConfirmCard
          // From the API, not from the query: a forged link shows what it deletes.
          question={`Excluir a tarefa ${task.title}?`}
          action={deleteTaskAction}
          hidden={{ taskId: task.id, title: task.title }}
          confirmLabel="Excluir"
          backHref={page}
        />
      ) : (
        <Link
          href={`${page}?delete=1` as Route}
          scroll={false}
          className={`self-start ${buttonVariants({ variant: 'outline' })}`}
        >
          Excluir tarefa
        </Link>
      )}
    </section>
  );
}
