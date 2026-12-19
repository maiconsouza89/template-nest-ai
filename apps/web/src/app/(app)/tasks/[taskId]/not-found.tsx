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
      <Link href="/tasks" className="self-start underline">
        Ver as tarefas
      </Link>
    </TaskPagePlaceholder>
  );
}
