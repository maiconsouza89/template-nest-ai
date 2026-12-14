import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DeleteTask } from '@/features/tasks/delete/delete-task';
import { TaskDetail } from '@/features/tasks/detail/task-detail';
import { TaskHeader } from '@/features/tasks/detail/task-header';
import { TaskNotice } from '@/features/tasks/detail/task-notice';
import { EditTaskForm } from '@/features/tasks/edit/edit-task-form';

export const metadata: Metadata = { title: 'Tarefa' };

export default function TaskPage({
  params,
  searchParams,
}: PageProps<'/tasks/[taskId]'>) {
  return (
    <>
      {/* Streamed, with the API: it needs JavaScript to show. The form and
          the deletion are inside: they have nothing to act on without the
          task. */}
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <TaskDetail params={params}>
          {(task) => (
            <div className="flex flex-col gap-8">
              <TaskHeader task={task} />
              <TaskNotice searchParams={searchParams} />
              <EditTaskForm task={task} />
              <DeleteTask task={task} searchParams={searchParams} />
            </div>
          )}
        </TaskDetail>
      </Suspense>
      <noscript>
        <p>Para ver e gerir as tarefas, ligue o JavaScript do navegador.</p>
      </noscript>
    </>
  );
}
