import Link from 'next/link';
import { formatDateTime, type Task } from '../task';

/** The title of the task, when it was created and the way back to the list. */
export function TaskHeader({ task }: { task: Task }) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-3xl font-semibold">{task.title}</h1>
      <p className="text-muted-foreground">
        Criada em{' '}
        <time dateTime={task.createdAt}>{formatDateTime(task.createdAt)}</time>
      </p>
      <Link
        href="/tasks"
        className="self-start underline-offset-4 hover:underline"
      >
        Voltar às tarefas
      </Link>
    </header>
  );
}
