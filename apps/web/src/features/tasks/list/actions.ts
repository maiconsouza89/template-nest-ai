'use server';

import { redirect } from 'next/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import type { Task } from '../task';
import { listTasks } from './list-tasks.api';
import {
  type TaskListQuery,
  taskListPath,
  taskListQueryOf,
} from './task-list-query';

/**
 * The next page of the list, the instant it was read (ISO) and the cursor
 * of the page after it; or that it could not be read.
 */
export type MoreTasks =
  | { ok: true; items: Task[]; nextCursor: string | null; now: string }
  | { ok: false };

/**
 * The page of the tasks of the active organization after `cursor`, in the
 * tab, the search and the order of `filter`: the list in sight, of the
 * organization of `organizationId`, asks for it by "Carregar mais". The
 * arguments come from the browser, so they are read as the URL is: a value
 * the API would refuse is none.
 */
export async function loadMoreTasksAction(
  filter: TaskListQuery,
  cursor: string,
  organizationId: string,
): Promise<MoreTasks> {
  // Read as the URL: a status or an order it does not know, or a search
  // that is not a text, is none.
  const query = taskListQueryOf(Object(filter));
  if (typeof cursor !== 'string' || cursor === '') return { ok: false };
  const path = taskListPath(query);

  // The call itself is the real check of the session.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(path));
  // The organization is the active one, never one of the browser.
  const active = await readActiveOrganization();
  if (active.status === 'signed-out') await endRefusedSession(path);
  if (active.status === 'unavailable') return { ok: false };
  // No organization to list, or another one active since the list was
  // read, as by another tab: the page, read again, shows which.
  if (active.status !== 'active' || active.organization.id !== organizationId) {
    redirect(path);
  }

  const answer = await listTasks(api, active.organization.id, query, cursor);
  if (answer.status === 401) await endRefusedSession(path);
  if (!answer.ok) return { ok: false };
  const { items, nextCursor } = answer.data;
  return { ok: true, items, nextCursor, now: new Date().toISOString() };
}
