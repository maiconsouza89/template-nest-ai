import type { Route } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import {
  GETTING_STARTED_STEPS,
  type GettingStartedStep,
  gettingStartedPath,
} from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { readGettingStartedProgress } from '../read-getting-started-progress.api';
import { GettingStartedSteps } from './getting-started-steps';
import { InvitationsStepForm } from './invitations-step-form';
import { OrganizationStepForm } from './organization-step-form';
import { STEP_FIELDS_CLASS } from './step-class';
import { STEP_TITLES } from './step-fields';
import { TaskStepForm } from './task-step-form';

/** The step of `?step=`, or `undefined` for none or one that is not a step. */
const stepOf = (value: unknown): GettingStartedStep | undefined =>
  GETTING_STARTED_STEPS.find((step) => step === value);

/**
 * The getting started, for the owner of the active organization: the
 * trail, the title of the step of the URL and its form. Read outside
 * `<Suspense>`, as a blocking route, for the steps to work without
 * JavaScript: the first one shows the name of the organization. Without a
 * step, or with one that is not, it goes to the first step left; for who is
 * not the owner, or has no active organization, to the start.
 */
export async function GettingStarted({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const step = stepOf((await searchParams).step);
  const page = gettingStartedPath(step);

  const api = await getAuthenticatedApi();
  if (!api) return <GoTo path={loginPath(page)} />;
  const active = await readActiveOrganization();
  switch (active.status) {
    case 'signed-out':
      return <GoTo path={endSessionPath(page)} />;
    case 'unavailable':
      return (
        <p className="text-muted-foreground">
          Não foi possível carregar a organização ativa. Tente de novo em
          instantes.
        </p>
      );
    case 'none':
    case 'choose':
      return <GoTo path="/" />;
  }
  const { organization } = active;
  if (organization.role !== 'owner') return <GoTo path="/" />;
  if (!step) {
    const progress = await readGettingStartedProgress(api, organization);
    return <GoTo path={gettingStartedPath(progress?.next ?? 'organization')} />;
  }

  return (
    <div className={`flex flex-col gap-6 ${STEP_FIELDS_CLASS}`}>
      <GettingStartedSteps current={step} />
      <h1 className="text-2xl font-semibold">{STEP_TITLES[step]}</h1>
      {step === 'organization' && (
        // A new name is a new form: the field starts from it.
        <OrganizationStepForm
          key={organization.name}
          organization={organization}
        />
      )}
      {step === 'invitations' && (
        <InvitationsStepForm organizationId={organization.id} />
      )}
      {step === 'task' && <TaskStepForm />}
    </div>
  );
}

/**
 * Goes to `path`. In `<Suspense>`, with no fallback: the response already
 * began, and a redirect there works without JavaScript too.
 */
function GoTo({ path }: { path: string }) {
  return (
    <Suspense>
      <Redirect path={path} />
    </Suspense>
  );
}

async function Redirect({ path }: { path: string }): Promise<null> {
  redirect(path as Route);
}
