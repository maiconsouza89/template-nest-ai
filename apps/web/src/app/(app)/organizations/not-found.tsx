import { Building2 } from 'lucide-react';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from '@/components/ui/empty';

// Whether the organization does not exist, the account is not a member of
// it, or its role does not see the tab: the same page, which tells none.
// Here and not in the area: it takes the place of the header and the tabs.
export default function OrganizationNotFound() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Building2 aria-hidden />
        </EmptyMedia>
        <h1 className="text-lg font-semibold">Organização não encontrada</h1>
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
  );
}
