import Link from 'next/link';
import { Alert } from '@/components/ui/alert';
import { organizationTabPath } from '@/lib/navigation';
import type { PreviewOrganization } from './read-deletion-preview.api';

/**
 * Why the account cannot be deleted: the organizations it is the only
 * owner of, with other members, each a link to its Danger zone, where the
 * ownership is transferred or the organization deleted. In the card and in
 * the dialog.
 */
export function SoleOwnerAlert({
  organizations,
}: {
  organizations: PreviewOrganization[];
}) {
  return (
    <Alert variant="destructive" className="wrap-anywhere">
      <p>
        Você é o único proprietário destas organizações. Transfira a propriedade
        ou exclua cada uma antes de excluir a sua conta.
      </p>
      <ul className="flex flex-col gap-1">
        {organizations.map(({ id, name }) => (
          <li key={id}>
            <Link
              href={organizationTabPath(id, 'danger')}
              className="underline underline-offset-3 hover:text-foreground"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </Alert>
  );
}
