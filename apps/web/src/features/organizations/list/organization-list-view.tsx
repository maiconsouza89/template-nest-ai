import Link from 'next/link';
import { Building2Icon, CircleCheckIcon, PlusIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import type { OrganizationPage } from './list-organizations.api';
import { OrganizationListItems } from './organization-list-items';

/** The link to the creation of an organization, a button. */
export function NewOrganizationLink() {
  return (
    <Link href="/organizations/new" className={buttonVariants({ size: 'lg' })}>
      <PlusIcon data-icon="inline-start" />
      Criar organização
    </Link>
  );
}

/** The title of the page, with what goes on its side. */
export function OrganizationListTitle({
  children,
}: {
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <h1 className="flex-1 text-2xl font-semibold">Organizações</h1>
      {children}
    </div>
  );
}

/** The account is a member of no organization: an invitation to create one. */
function NoOrganization() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Building2Icon />
        </EmptyMedia>
        <EmptyTitle>Você não participa de nenhuma organização</EmptyTitle>
        <EmptyDescription>
          Crie uma organização para dividir as tarefas com outras pessoas.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <NewOrganizationLink />
      </EmptyContent>
    </Empty>
  );
}

/**
 * The first page of the organizations of the account: each a link to its
 * page, with the role of the account and how many members it has, in a
 * table on a computer and in a list on a phone, and "Carregar mais" below
 * them while there are more. The one of `activeId` has the badge "Ativa".
 * The title links to the creation of an organization; without any, only
 * the invitation to create one does. Shows the `notice` of the query, when
 * given.
 */
export function OrganizationListView({
  page,
  activeId,
  notice,
}: {
  page: OrganizationPage;
  activeId?: string;
  notice?: string | null;
}) {
  const empty = page.items.length === 0;
  return (
    <>
      <OrganizationListTitle>
        {!empty && <NewOrganizationLink />}
      </OrganizationListTitle>
      {notice && (
        <Alert role="status">
          <CircleCheckIcon />
          <AlertTitle>{notice}</AlertTitle>
        </Alert>
      )}
      {empty ? (
        <NoOrganization />
      ) : (
        <OrganizationListItems page={page} activeId={activeId} />
      )}
    </>
  );
}
