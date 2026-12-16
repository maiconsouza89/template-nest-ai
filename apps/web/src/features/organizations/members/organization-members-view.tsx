import Link from 'next/link';
import { SearchIcon } from 'lucide-react';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import type { Organization } from '../organization';
import type { MemberPage } from './list-members.api';
import { membersPath } from './member-list-query';
import { MemberListItems } from './member-list-items';
import { MemberSearch } from './member-search';
import { MembersToolbar } from './members-toolbar';

/** No member has the search `q` in the email: a link to every member. */
function NoMemberFound({
  organizationId,
  q,
}: {
  organizationId: string;
  q: string;
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhum membro encontrado</EmptyTitle>
        <EmptyDescription>
          Nenhum email da organização tem “{q}”.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Link
          href={membersPath(organizationId)}
          // Merged: the border of `outline` overrides the transparent one
          // of the base only through `cn`.
          className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
        >
          Limpar busca
        </Link>
      </EmptyContent>
    </Empty>
  );
}

/**
 * The first page of the members of `organization` with the search `q`,
 * under the search and the `toolbarActions`: each with the menu of what
 * the account of `viewerId` may do to them, in a table on a computer and
 * in a list on a phone, and "Carregar mais" below them while there are
 * more. A search with no member tells it, with the link that clears it.
 */
export function OrganizationMembersView({
  organization,
  page,
  viewerId,
  q,
  toolbarActions,
}: {
  organization: Organization;
  page: MemberPage;
  viewerId: string | null;
  q?: string;
  toolbarActions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <MembersToolbar
        search={<MemberSearch organizationId={organization.id} q={q} />}
        actions={toolbarActions}
      />
      {q && page.items.length === 0 ? (
        <NoMemberFound organizationId={organization.id} q={q} />
      ) : (
        <div className="flex flex-col gap-4">
          <MemberListItems
            organization={organization}
            viewerId={viewerId}
            page={page}
            q={q}
          />
        </div>
      )}
    </div>
  );
}
