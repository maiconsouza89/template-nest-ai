import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

type Task = components['schemas']['TaskResponse'];

const TIMEOUT_MS = 5_000;

/**
 * Creates a task of `title` in the organization of `organizationId`, the
 * other fields as the API leaves them: the task created, its title
 * trimmed. A 400 on `title`, a 403 `email_unverified`, a 404
 * `organization_not_found` for who is not a member, a 409
 * `task_title_taken` when another task of the organization has the title.
 */
export const createTask = (
  api: ApiClient,
  organizationId: string,
  title: string,
): Promise<ApiAnswer<Task>> =>
  answerOf(
    api.POST('/api/v1/organizations/{organizationId}/tasks', {
      params: { path: { organizationId } },
      body: { title },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
