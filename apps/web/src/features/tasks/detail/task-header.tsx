import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import type { Task } from '../task';

/**
 * The way back to the list, above the title of the task, with `actions`
 * next to the title: "Editar" and "Excluir" when it is read, none in its
 * form. On the phone, the actions go under the title.
 */
export function TaskHeader({
  task,
  actions,
}: {
  task: Task;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-col gap-6">
      <Link
        href="/tasks"
        className={`self-start ${buttonVariants({ variant: 'link', size: 'lg' })}`}
      >
        Voltar às tarefas
      </Link>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <h1 className="min-w-0 flex-1 text-2xl font-semibold break-words">
          {task.title}
        </h1>
        {/* Empty in the form: the actions are only of the task to read. */}
        <div className="flex gap-2 empty:hidden">{actions}</div>
      </div>
    </header>
  );
}
