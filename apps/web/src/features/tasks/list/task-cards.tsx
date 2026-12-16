import Link from 'next/link';
import { taskPath } from '../task';
import { TaskDue } from '../task-due';
import { Person } from '@/components/identity/person';
import { TaskStatusBadge } from '../task-status-badge';
import type { ShownTask } from './task-pages';
import { TASK_LINK } from './task-table';

/**
 * The tasks in sight, as the phone shows them: an item of two lines each,
 * the title and the status on the first, the assignee and the due date on
 * the second.
 */
export function TaskCards({ tasks }: { tasks: ShownTask[] }) {
  return (
    <ul className="flex flex-col">
      {tasks.map(({ task, now }) => (
        <li
          key={task.id}
          className="flex flex-col gap-1 border-b py-3 text-sm first:pt-0"
        >
          <div className="flex items-center gap-3">
            <Link
              href={taskPath(task.id)}
              className={`min-w-0 flex-1 truncate font-medium ${TASK_LINK}`}
            >
              {task.title}
            </Link>
            <TaskStatusBadge status={task.status} />
          </div>
          <div className="flex items-center gap-3">
            <span className="flex min-w-0 flex-1">
              <Person person={task.assignee} empty="Sem responsável" />
            </span>
            <span className="shrink-0">
              <TaskDue task={task} now={now} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
