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

// What has a click of its own in a row.
const CONTROLS = 'a, button, input, select, textarea, [role="menuitem"]';

/**
 * A click in a row that its link did not get, on what sits above the link
 * for its tooltip, as the assignee and the avatar of the author: the link
 * gets it, with its keys, and opens the task as a click elsewhere in the
 * row does. The tooltip still opens with the pointer over it or the focus.
 */
function passToRowLink(event: React.MouseEvent<HTMLTableRowElement>) {
  const target = event.target as Element;
  // Kept: a click of a control of its own, as the link itself; one that
  // only bubbles through React, from an open tooltip in the portal; and
  // one that ends a selection of the text, as of the name.
  if (
    !event.currentTarget.contains(target) ||
    target.closest(CONTROLS) ||
    window.getSelection()?.toString()
  ) {
    return;
  }
  const link = event.currentTarget.querySelector('a');
  if (!link) return;
  // The native click as the init: its keys, and that it bubbles.
  link.dispatchEvent(new MouseEvent('click', event.nativeEvent));
}

/**
 * The tasks in sight, a row each, as the computer shows them: the whole
 * row opens the task, the assignee and the author included. The assignee
 * by the name, the author only by the avatar, the name of its cell
 * "Autor: <nome>"; the due date overdue or not at the instant its page was
 * read.
 */
export function TaskTable({ tasks }: { tasks: ShownTask[] }) {
  return (
    <TaskTableBox>
      <TaskTableHeader />
      <TableBody>
        {tasks.map(({ task, now }) => (
          <TableRow
            key={task.id}
            onClick={passToRowLink}
            className="relative cursor-pointer hover:bg-muted"
          >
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
            {/* The name, with its tooltip, above the link of the row: its
                click goes to the link by the row. */}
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
