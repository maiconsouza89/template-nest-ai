import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { CreateTaskGate } from '@/features/tasks/create/create-task-gate';
import { taskCrumbs } from '@/features/tasks/task-page';

export const metadata: Metadata = { title: 'Nova tarefa' };

export default function NewTaskPage() {
  return (
    <>
      <PageBar crumbs={taskCrumbs('Nova tarefa')} />
      <PageBody width="form">
        <h1 className="text-2xl font-semibold">Nova tarefa</h1>
        {/* Inside the boundary: the form needs the members, from the API,
            and JavaScript, for its fields. */}
        <Suspense fallback={null}>
          <CreateTaskGate />
        </Suspense>
        <noscript>
          <p>Para criar uma tarefa, ligue o JavaScript do navegador.</p>
        </noscript>
      </PageBody>
    </>
  );
}
