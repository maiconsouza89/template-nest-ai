import type { Route } from 'next';
import Link from 'next/link';

// Whether the organization does not exist or the account is not a member
// of it: the same page, which tells neither.
export default function OrganizationNotFound() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-semibold">Organização não encontrada</h1>
      <p className="text-muted-foreground">
        Ela não existe ou você não é membro dela.
      </p>
      {/* A Route: the page of the list comes with another task. */}
      <Link href={'/organizations' as Route} className="self-start underline">
        Ver suas organizações
      </Link>
    </div>
  );
}
