import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

/** What a page of tasks shows to an account that is a member of no organization. */
export function NoOrganization() {
  return (
    <>
      <p className="text-muted-foreground">
        Você não é membro de nenhuma organização.
      </p>
      <Link
        href="/organizations/new"
        // 44px tall on the phone, to tap.
        className={buttonVariants({ className: 'self-start max-md:h-11' })}
      >
        Criar organização
      </Link>
    </>
  );
}
