'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useState, useTransition } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { loadMoreTasksAction } from './actions';
import type { TaskPage } from './list-tasks.api';
import type { TaskListQuery } from './task-list-query';
import {
  appendPage,
  LIST_UNAVAILABLE,
  type ShownTask,
  shownTasksOf,
} from './task-pages';
import { cn } from 'cn';
import { TaskCards } from './task-cards';
import { CONTROL_HEIGHT } from './task-list-look';
import { TaskTable } from './task-table';

/**
 * The tasks in sight: the first page, read at `now`, and the ones added
 * below it by "Carregar mais", while there are more, each page with the
 * instant it was read. In a table from `md` on, in a list below it. A new
 * first page starts again from it: the parent gives this one a new `key`.
 */
export function TaskListItems({
  page,
  now,
  filter,
  organizationId,
}: {
  page: TaskPage;
  now: Date;
  filter: TaskListQuery;
  organizationId: string;
}) {
  const [tasks, setTasks] = useState<ShownTask[]>(() =>
    shownTasksOf({ items: page.items, now }),
  );
  const [cursor, setCursor] = useState(page.nextCursor);
  const [failed, setFailed] = useState(false);
  const [loading, startTransition] = useTransition();

  const loadMore = (after: string) =>
    startTransition(async () => {
      const more = await loadMoreTasksAction(
        filter,
        after,
        organizationId,
        // Not reached, as offline: the tasks in sight stay, with the alert.
      ).catch(() => undefined);
      // After an await, the updates are a transition only inside another.
      startTransition(() => {
        setFailed(!more?.ok);
        if (!more?.ok) return;
        setTasks((shown) =>
          appendPage(shown, { items: more.items, now: new Date(more.now) }),
        );
        setCursor(more.nextCursor);
      });
    });

  return (
    <>
      <div className="hidden md:block">
        <TaskTable tasks={tasks} />
      </div>
      <div className="md:hidden">
        <TaskCards tasks={tasks} />
      </div>
      {failed && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{LIST_UNAVAILABLE}</AlertTitle>
        </Alert>
      )}
      {cursor && (
        <Button
          variant="outline"
          size="lg"
          className={cn(CONTROL_HEIGHT, 'self-center')}
          disabled={loading}
          onClick={() => loadMore(cursor)}
        >
          {loading && <Spinner data-icon="inline-start" />}
          Carregar mais
        </Button>
      )}
    </>
  );
}
