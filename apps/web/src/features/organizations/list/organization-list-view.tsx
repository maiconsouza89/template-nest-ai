import type { Route } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { roleLabel } from '../organization';
import type { OrganizationPage } from './list-organizations.api';

const LINK = 'underline-offset-4 hover:underline';

/**
 * A page of the organizations of the account: each a link to its page,
 * with the role, and the link to the next page when there is one. The
 * first page links to the creation of an organization, empty or not.
 */
export function OrganizationListView({
  page: { items, nextCursor },
  isFirstPage,
}: {
  page: OrganizationPage;
  isFirstPage: boolean;
}) {
  return (
    <div className="flex flex-col gap-6">
      {isFirstPage && (
        <Link
          href="/organizations/new"
          className={`self-start ${buttonVariants()}`}
        >
          Criar organização
        </Link>
      )}
      {items.length === 0 ? (
        isFirstPage ? (
          <p className="text-muted-foreground">
            Você não é membro de nenhuma organização.
          </p>
        ) : (
          // The organizations after the cursor are gone, as when the account
          // left them.
          <p className="text-muted-foreground">
            Não há mais organizações.{' '}
            <Link href="/organizations" className={`text-foreground ${LINK}`}>
              Voltar à primeira página
            </Link>
          </p>
        )
      ) : (
        <ul className="divide-y rounded-lg border">
          {items.map(({ id, name, role }) => (
            <li
              key={id}
              className="flex items-center justify-between gap-4 px-4 py-3"
            >
              {/* The page of the organization is not a route yet. */}
              <Link
                href={`/organizations/${id}` as Route}
                className={`font-medium ${LINK}`}
              >
                {name}
              </Link>
              <span className="text-sm text-muted-foreground">
                {roleLabel(role)}
              </span>
            </li>
          ))}
        </ul>
      )}
      {nextCursor && (
        <Link
          href={`/organizations?cursor=${encodeURIComponent(nextCursor)}`}
          className={`self-end text-sm ${LINK}`}
        >
          Próxima página
        </Link>
      )}
    </div>
  );
}
