import { Badge } from '@/components/ui/badge';
import { statusLabel, type TaskStatus } from './task';

const VARIANTS = {
  todo: 'outline',
  doing: 'secondary',
  done: 'default',
} as const satisfies Record<TaskStatus, string>;

/** The status of a task, as a badge: the same in the list and in its page. */
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge variant={VARIANTS[status]}>{statusLabel(status)}</Badge>;
}
