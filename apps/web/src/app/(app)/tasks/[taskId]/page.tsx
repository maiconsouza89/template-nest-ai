import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DeleteTask } from '@/features/tasks/delete/delete-task';
import { EditTaskLink } from '@/features/tasks/detail/edit-task-link';
import { TaskActions } from '@/features/tasks/detail/task-actions';
import { TaskDetail } from '@/features/tasks/detail/task-detail';
import { TaskHeader } from '@/features/tasks/detail/task-header';
import { TaskNotice } from '@/features/tasks/detail/task-notice';
import { TaskSummary } from '@/features/tasks/detail/task-summary';
import { EditTask } from '@/features/tasks/edit/edit-task';

export const metadata: Metadata = { title: 'Tarefa' };

export default function TaskPage({
  params,
  searchParams,
}: PageProps<'/tasks/[taskId]'>) {
  return (
    <>
      {/* Streamed, with the API: it needs JavaScript to show. The task is
          read, or in its form with `?edit=1`; each section reads the query
          it needs. */}
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <TaskDetail params={params}>
          {(task) => (
            <div className="flex flex-col gap-6">
              <TaskHeader
                task={task}
                actions={
                  <TaskActions searchParams={searchParams}>
                    <EditTaskLink taskId={task.id} />
                    <DeleteTask task={{ id: task.id, title: task.title }} />
                  </TaskActions>
                }
              />
              <TaskNotice searchParams={searchParams} />
              <TaskSummary task={task} searchParams={searchParams} />
              <EditTask task={task} searchParams={searchParams} />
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
