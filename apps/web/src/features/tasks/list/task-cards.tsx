import Link from 'next/link';
import { cn } from 'cn';
import { taskPath } from '../task';
import { TaskDue } from '../task-due';
import { TaskStatusBadge } from '../task-status-badge';
import { TaskAssigneeAvatar } from './task-author';
import type { ShownTask } from './task-pages';
import { TASK_LINK } from './task-list-look';

/**
 * The tasks in sight, as the phone shows them: an item each, the whole of
 * it opening the task. The title on top, whole in as many lines as it
 * takes; below it, the status, the due date, when it has one, and the
 * avatar of the assignee at the right.
 */
export function TaskCards({ tasks }: { tasks: ShownTask[] }) {
  return (
    <ul className="flex flex-col">
      {tasks.map(({ task, now }) => (
        <li
          key={task.id}
          className="relative flex min-h-11 flex-col gap-1.5 border-b px-4 py-3"
        >
          <Link
            href={taskPath(task.id)}
            className={cn('text-sm break-words', TASK_LINK)}
          >
            {task.title}
          </Link>
          <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <TaskStatusBadge status={task.status} />
            {task.dueAt && <TaskDue task={task} now={now} />}
            <span className="ml-auto">
              <TaskAssigneeAvatar assignee={task.assignee} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
