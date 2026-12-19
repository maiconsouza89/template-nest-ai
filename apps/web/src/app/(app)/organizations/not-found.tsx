import { Building2 } from 'lucide-react';
import Link from 'next/link';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { buttonVariants } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from '@/components/ui/empty';
import { organizationsCrumb } from '@/features/organizations/organization';

// Whether the organization does not exist, the account is not a member of
// it, or its role does not see the tab: the same page, which tells none.
export default function OrganizationNotFound() {
  return (
    <>
      <PageBar crumbs={[organizationsCrumb(false)]} />
      <PageBody width="form">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2 aria-hidden />
            </EmptyMedia>
            <h1 className="text-lg font-semibold">
              Organização não encontrada
            </h1>
            <EmptyDescription>
              Ela não existe ou você não é membro dela.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Link
              href="/organizations"
              className={buttonVariants({ variant: 'outline' })}
            >
              Ver suas organizações
            </Link>
          </EmptyContent>
        </Empty>
      </PageBody>
    </>
  );
}
