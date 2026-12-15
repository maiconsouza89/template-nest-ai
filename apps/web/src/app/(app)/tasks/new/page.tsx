import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { CreateTaskGate } from '@/features/tasks/create/create-task-gate';

export const metadata: Metadata = { title: 'Nova tarefa' };

export default function NewTaskPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Nova tarefa</h1>
      <Link
        href="/tasks"
        className="self-start underline-offset-4 hover:underline"
      >
        Voltar às tarefas
      </Link>
      {/* Inside the boundary: the form needs the members, from the API, and
          JavaScript, for its fields. */}
      <Suspense fallback={null}>
        <CreateTaskGate />
      </Suspense>
      <noscript>
        <p>Para criar uma tarefa, ligue o JavaScript do navegador.</p>
      </noscript>
    </div>
  );
}
