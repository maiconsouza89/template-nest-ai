import Link from 'next/link';
import { Person } from '@/components/identity/person';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from 'cn';
import { taskPath } from '../task';
import { TaskDue } from '../task-due';
import { TaskStatusBadge } from '../task-status-badge';
import { authorLabel, TaskAuthor } from './task-author';
import { TASK_LINK } from './task-list-look';
import type { ShownTask } from './task-pages';

// The header of the tables of the tasks, as in the design. Here and not in
// `table.tsx`: the tables of the organizations have other headers.
const HEAD = 'h-10 text-xs font-normal text-muted-foreground';

/** The columns of the table, with their widths, as in the design. */
export const TASK_COLUMNS = [
  ['Título', undefined],
  ['Status', 'w-40'],
  ['Responsável', 'w-55'],
  ['Prazo', 'w-55'],
  ['Autor', 'w-22'],
] as const;

/**
 * The box of a table of the tasks: with a border and round corners, which
 * cut the rows, rows of 48px and cells 16px from each side. Also the one
 * of the skeleton. At least 808px wide, for the title to keep 120px next to
 * the columns of fixed width: in a narrower panel, the table scrolls
 * sideways in its box.
 */
export function TaskTableBox({ children }: { children: React.ReactNode }) {
  return (
    <div data-slot="task-table" className="overflow-hidden rounded-lg border">
      <Table className="min-w-202 table-fixed [&_tbody_tr]:h-12 [&_td]:px-4 [&_th]:px-4">
        {children}
      </Table>
    </div>
  );
}

/** The header of the table of the tasks: also the one of the skeleton. */
export function TaskTableHeader() {
  return (
    <TableHeader className="bg-muted">
      <TableRow className="hover:bg-transparent">
        {TASK_COLUMNS.map(([name, width]) => (
          <TableHead key={name} className={cn(HEAD, width)}>
            {name}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

/**
 * The tasks in sight, a row each, as the computer shows them: the whole
 * row opens the task. The assignee by the name, the author only by the
 * avatar, the name of its cell "Autor: <nome>"; the due date overdue or not
 * at the instant its page was read.
 */
export function TaskTable({ tasks }: { tasks: ShownTask[] }) {
  return (
    <TaskTableBox>
      <TaskTableHeader />
      <TableBody>
        {tasks.map(({ task, now }) => (
          <TableRow key={task.id} className="relative hover:bg-muted">
            <TableCell>
              <Link
                href={taskPath(task.id)}
                className={cn('block truncate', TASK_LINK)}
              >
                {task.title}
              </Link>
            </TableCell>
            <TableCell>
              <TaskStatusBadge status={task.status} />
            </TableCell>
            {/* The name, with its tooltip, above the link of the row. */}
            <TableCell className="**:data-[slot=tooltip-trigger]:relative **:data-[slot=tooltip-trigger]:z-10">
              <Person
                person={task.assignee}
                empty="Sem responsável"
                email={false}
              />
            </TableCell>
            <TableCell>
              <TaskDue task={task} now={now} />
            </TableCell>
            <TableCell aria-label={authorLabel(task.author)}>
              <TaskAuthor author={task.author} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </TaskTableBox>
  );
}
