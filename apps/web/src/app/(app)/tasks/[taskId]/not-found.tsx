import Link from 'next/link';
import { TaskPagePlaceholder } from '@/features/tasks/detail/task-page-frame';

// Whether the task does not exist or is of another organization, one of
// the account included: the same page, which tells neither.
export default function TaskNotFound() {
  return (
    <TaskPagePlaceholder>
      <h1 className="text-3xl font-semibold">Tarefa não encontrada</h1>
      <p className="text-muted-foreground">
        Ela não existe ou não é da organização ativa.
      </p>
      {/* 44px tall on the phone, to tap. */}
      <Link
        href="/tasks"
        className="inline-flex items-center self-start underline max-md:h-11"
      >
        Ver as tarefas
      </Link>
    </TaskPagePlaceholder>
  );
}
