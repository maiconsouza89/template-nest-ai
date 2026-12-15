import Link from 'next/link';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { buttonVariants } from '@/components/ui/button';
import type { SearchParams } from '@/lib/search-params';
import { type Organization, organizationTabPath } from '../organization';
import { cursorsOf } from '../organization-cursors';
import { leaveOrganizationAction } from './actions';

const HEADING_ID = 'leave-organization';

/**
 * The section of leaving the organization, for any role: the link that asks
 * for it, or, when the URL has `?leave=1`, the step that confirms it. The API
 * refuses the last owner.
 */
export async function LeaveOrganization({
  organization,
  searchParams,
}: {
  organization: Organization;
  searchParams: SearchParams;
}) {
  // The cursors of the page stay, so going back keeps the lists in sight.
  const cursors = await cursorsOf(searchParams);
  const asking = (await searchParams).leave === '1';

  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-4">
      <h2 id={HEADING_ID} className="text-xl font-semibold">
        Sair da organização
      </h2>
      {asking ? (
        <ConfirmCard
          // From the API, not from the query: a forged link shows what it leaves.
          question={`Sair da ${organization.name}?`}
          action={leaveOrganizationAction}
          hidden={{ organizationId: organization.id, name: organization.name }}
          confirmLabel="Sair"
          backHref={organizationTabPath(organization.id, 'danger', cursors)}
        />
      ) : (
        <Link
          href={organizationTabPath(organization.id, 'danger', {
            leave: '1',
            ...cursors,
          })}
          scroll={false}
          className={`self-start ${buttonVariants({ variant: 'outline' })}`}
        >
          Sair da organização
        </Link>
      )}
    </section>
  );
}
