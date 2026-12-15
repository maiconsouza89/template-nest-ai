import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { DEFAULT_TASK_SORT } from './task-list-query';
import { TASK_COLUMNS, TaskTableHeader, TaskTabs } from './task-list-view';
import { TaskSearch } from './task-search';

const ROWS = 6;

/**
 * The list of the tasks while the API answers: the title, the tabs without
 * the count, the search and the rows of the table in Skeleton. Only a
 * picture of the page, inert: what is read is that it loads.
 */
export function TaskListSkeleton() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Tarefas</h1>
      <p role="status" className="sr-only">
        Carregando…
      </p>
      <div inert className="flex flex-col gap-6">
        <TaskTabs sort={DEFAULT_TASK_SORT} counts={null} />
        <TaskSearch sort={DEFAULT_TASK_SORT} />
        <Table className="table-fixed">
          <TaskTableHeader />
          <TableBody>
            {Array.from({ length: ROWS }, (_, row) => (
              <TableRow key={row}>
                {TASK_COLUMNS.map(([name]) => (
                  <TableCell key={name}>
                    <Skeleton className="h-4 w-3/4" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
