import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TaskList } from '@/features/tasks/list/task-list';
import { TaskListSkeleton } from '@/features/tasks/list/task-list-skeleton';

export const metadata: Metadata = { title: 'Tarefas' };

export default function TasksPage({ searchParams }: PageProps<'/tasks'>) {
  return (
    <div className="flex flex-col gap-6">
      {/* Streamed, with the API: it needs JavaScript to show. */}
      <Suspense fallback={<TaskListSkeleton />}>
        <TaskList searchParams={searchParams} />
      </Suspense>
      <noscript>
        <p>Para ver e gerir as tarefas, ligue o JavaScript do navegador.</p>
      </noscript>
    </div>
  );
}
