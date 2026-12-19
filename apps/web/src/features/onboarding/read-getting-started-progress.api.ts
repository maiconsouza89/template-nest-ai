import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import {
  GETTING_STARTED_STEPS,
  type GettingStartedStep,
} from '@/lib/navigation';

/**
 * The name the API gives to the organization of a sign-up
 * (`DEFAULT_ORGANIZATION_NAME`, of `apps/api/src/auth/auth.service.ts`):
 * while it has it, the step Organização is left.
 */
const SIGN_UP_ORGANIZATION_NAME = 'Minha organização';

/** The steps of the getting started an organization has done, by its data. */
export interface GettingStartedProgress {
  steps: Record<GettingStartedStep, boolean>;
  /** How many of the steps are done. */
  done: number;
  /** The first step left, in the order of the trail; `null` with all done. */
  next: GettingStartedStep | null;
}

const TIMEOUT_MS = 5_000;

/**
 * The progress of the getting started of `organization`, by its data, never
 * kept: Organização, once its name is no longer the one of the sign-up;
 * Convites, once it has another member or a pending invitation; Primeira
 * tarefa, once it has a task. `null` when the API does not answer any of
 * the three readings with a success: who calls it shows nothing.
 */
export async function readGettingStartedProgress(
  api: ApiClient,
  organization: { id: string; name: string },
): Promise<GettingStartedProgress | null> {
  const path = { organizationId: organization.id };
  const [found, invitations, counts] = await Promise.all([
    // Only for the number of members, which the active organization lacks.
    answerOf(
      api.GET('/api/v1/organizations/{organizationId}', {
        params: { path },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
    ),
    answerOf(
      api.GET('/api/v1/organizations/{organizationId}/invitations', {
        params: { path, query: { limit: 1 } },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
    ),
    answerOf(
      api.GET('/api/v1/organizations/{organizationId}/tasks/counts', {
        params: { path },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }),
    ),
  ]);
  if (!found.ok || !invitations.ok || !counts.ok) return null;

  const steps: Record<GettingStartedStep, boolean> = {
    organization: organization.name !== SIGN_UP_ORGANIZATION_NAME,
    invitations:
      found.data.memberCount > 1 || invitations.data.items.length > 0,
    task: counts.data.all > 0,
  };
  return {
    steps,
    done: GETTING_STARTED_STEPS.filter((step) => steps[step]).length,
    next: GETTING_STARTED_STEPS.find((step) => !steps[step]) ?? null,
  };
}
