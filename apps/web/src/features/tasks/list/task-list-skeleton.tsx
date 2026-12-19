import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { Skeleton } from '@/components/ui/skeleton';
import { TableBody, TableCell, TableRow } from '@/components/ui/table';
import { DEFAULT_TASK_SORT } from './task-list-query';
import { taskCrumbs } from '../task-page';
import { NewTaskLink, TaskToolbar } from './task-list-view';
import { TASK_COLUMNS, TaskTableBox, TaskTableHeader } from './task-table';

const ROWS = 6;

/**
 * The list of the tasks while the API answers: the bar of the page, with
 * the link to create one on the computer, the title, the chips without the
 * count, the search, the order and the rows of the table in Skeleton, the
 * author a circle. Only a picture of the page, inert: what is read is that
 * it loads. The title has no organization: it comes with the list. On the
 * phone, no "Nova tarefa": it floats in the list, not in its picture.
 */
export function TaskListSkeleton() {
  return (
    <>
      <PageBar
        crumbs={taskCrumbs()}
        actions={<NewTaskLink />}
        phoneActions={false}
      />
      <PageBody width="list">
        <h1 className="text-2xl font-semibold">Tarefas</h1>
        <p role="status" className="sr-only">
          Carregando…
        </p>
        <div inert className="flex flex-col gap-6">
          <TaskToolbar sort={DEFAULT_TASK_SORT} counts={null} />
          <TaskTableBox>
            <TaskTableHeader />
            <TableBody>
              {Array.from({ length: ROWS }, (_, row) => (
                <TableRow key={row}>
                  {TASK_COLUMNS.map(([name]) => (
                    <TableCell key={name}>
                      {name === 'Autor' ? (
                        <Skeleton className="size-6 rounded-full" />
                      ) : (
                        <Skeleton className="h-4 w-3/4" />
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </TaskTableBox>
        </div>
      </PageBody>
    </>
  );
}
