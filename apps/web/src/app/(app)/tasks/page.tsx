import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageBody } from '@/components/layout/page-body';
import { TaskList } from '@/features/tasks/list/task-list';
import { TaskListSkeleton } from '@/features/tasks/list/task-list-skeleton';

export const metadata: Metadata = { title: 'Tarefas' };

export default function TasksPage({ searchParams }: PageProps<'/tasks'>) {
  return (
    <>
      {/* Streamed, with the API: it needs JavaScript to show. The list
          and its Skeleton bring the bar of the page: "Nova tarefa" depends
          on the tasks. */}
      <Suspense fallback={<TaskListSkeleton />}>
        <TaskList searchParams={searchParams} />
      </Suspense>
      <noscript>
        <PageBody width="list">
          <p>Para ver e gerir as tarefas, ligue o JavaScript do navegador.</p>
        </PageBody>
      </noscript>
    </>
  );
}
