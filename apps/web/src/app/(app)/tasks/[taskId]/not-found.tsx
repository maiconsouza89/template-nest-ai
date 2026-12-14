import Link from 'next/link';

// Whether the task does not exist or is of another organization, one of
// the account included: the same page, which tells neither.
export default function TaskNotFound() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold">Tarefa não encontrada</h1>
      <p className="text-muted-foreground">
        Ela não existe ou não é da organização ativa.
      </p>
      <Link href="/tasks" className="self-start underline">
        Ver as tarefas
      </Link>
    </div>
  );
}
