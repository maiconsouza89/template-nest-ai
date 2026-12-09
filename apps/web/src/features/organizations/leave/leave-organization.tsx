import Link from 'next/link';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { buttonVariants } from '@/components/ui/button';
import type { SearchParams } from '@/lib/search-params';
import { type Organization, organizationPath } from '../organization';
import { leaveOrganizationAction } from './actions';

const HEADING_ID = 'leave-organization';
const CURSORS = ['membersCursor', 'invitationsCursor'];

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
  const query = await searchParams;
  // The cursors of the page stay, so going back keeps the lists in sight.
  const cursors = Object.fromEntries(
    CURSORS.flatMap((name) => {
      const cursor = query[name];
      return typeof cursor === 'string' && cursor ? [[name, cursor]] : [];
    }),
  );
  // Without a cursor, the page itself: `organizationPath` would end in `?`.
  const back = Object.keys(cursors).length > 0 ? cursors : undefined;
  const asking = query.leave === '1';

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
          backHref={organizationPath(organization.id, back)}
        />
      ) : (
        <Link
          href={organizationPath(organization.id, { leave: '1', ...cursors })}
          scroll={false}
          className={`self-start ${buttonVariants({ variant: 'outline' })}`}
        >
          Sair da organização
        </Link>
      )}
    </section>
  );
}
