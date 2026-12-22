'use server';

import { redirect } from 'next/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath, safeNext } from '@/lib/session/safe-next';
import { statusLabel } from '../task';
import { searchTasks } from './search-tasks.api';

/** The longest search the API takes. */
const MAX_SEARCH = 200;

/** A task a search found, as the palette shows it. */
export interface FoundTask {
  id: string;
  title: string;
  /** Its status, as the pages show it. */
  statusLabel: string;
}

/** The tasks a search found, or that it could not search. */
export type TaskSearch = { ok: true; items: FoundTask[] } | { ok: false };

/**
 * The first tasks of the active organization with `q` in the title: the
 * palette asks for them, from the page of `from`. Both come from the
 * browser: `q` is read as text, trimmed and cut at the limit of the API, and
 * `from` only as a path of the web. Without an active organization, none,
 * with no call. A session the API refused goes to the login, back to
 * `from`.
 */
export async function searchTasksAction(
  q: string,
  from: string,
): Promise<TaskSearch> {
  const text =
    typeof q === 'string' ? q.trim().slice(0, MAX_SEARCH).trim() : '';
  const path = safeNext(from);
  if (!text) return { ok: true, items: [] };

  // The call itself is the real check of the session.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(path));
  // The organization is the active one, never one of the browser.
  const active = await readActiveOrganization();
  if (active.status === 'signed-out') await endRefusedSession(path);
  if (active.status === 'unavailable') return { ok: false };
  if (active.status !== 'active') return { ok: true, items: [] };

  const answer = await searchTasks(api, active.organization.id, text);
  if (answer.status === 401) await endRefusedSession(path);
  if (!answer.ok) return { ok: false };
  return {
    ok: true,
    items: answer.data.items.map(({ id, title, status }) => ({
      id,
      title,
      statusLabel: statusLabel(status),
    })),
  };
}
