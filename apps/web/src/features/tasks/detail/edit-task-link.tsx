import { PencilIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { taskEditPath } from '../task-page';

/** The link to the form of the task of `taskId`, a button. */
export function EditTaskLink({ taskId }: { taskId: string }) {
  return (
    <Link
      href={taskEditPath(taskId) as Route}
      className={buttonVariants({ variant: 'outline', size: 'lg' })}
    >
      <PencilIcon data-icon="inline-start" />
      Editar
    </Link>
  );
}
