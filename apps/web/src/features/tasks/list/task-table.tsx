import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { taskPath } from '../task';
import { TaskDue } from '../task-due';
import { Person } from '@/components/identity/person';
import { TaskStatusBadge } from '../task-status-badge';
import type { ShownTask } from './task-pages';

/** The look of the link of a task, in the table and in the list. */
export const TASK_LINK = 'underline-offset-4 hover:underline';

/** The columns of the table, with their widths, as in the design. */
export const TASK_COLUMNS = [
  ['Título', undefined],
  ['Status', 'w-30'],
  ['Responsável', 'w-35'],
  // Wider than in the design: a due date with a time that passed, with
  // "Vencido", fits in one line.
  ['Prazo', 'w-52'],
  ['Autor', 'w-32.5'],
] as const;

/** The header of the table of the tasks: also the one of the skeleton. */
export function TaskTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        {TASK_COLUMNS.map(([name, width]) => (
          <TableHead key={name} className={width}>
            {name}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

/**
 * The tasks in sight, a row each, as the computer shows them: the due date
 * overdue or not at the instant its page was read.
 */
export function TaskTable({ tasks }: { tasks: ShownTask[] }) {
  return (
    <Table className="table-fixed">
      <TaskTableHeader />
      <TableBody>
        {tasks.map(({ task, now }) => (
          <TableRow key={task.id}>
            <TableCell>
              <Link
                href={taskPath(task.id)}
                className={`block truncate font-medium ${TASK_LINK}`}
              >
                {task.title}
              </Link>
            </TableCell>
            <TableCell>
              <TaskStatusBadge status={task.status} />
            </TableCell>
            <TableCell>
              <Person person={task.assignee} empty="Sem responsável" />
            </TableCell>
            <TableCell>
              <TaskDue task={task} now={now} />
            </TableCell>
            <TableCell>
              <Person person={task.author} empty="Conta excluída" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
