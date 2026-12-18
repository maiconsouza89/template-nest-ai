import { type Organization, formatDate } from '../organization';
import { canRename } from '../organization-abilities';

/**
 * The tab General of the organization: the block of its logo (`logo`),
 * then its name, in the form that renames it (`nameForm`), for whom may,
 * as text for the others, both of which the page composes; and when it
 * was created.
 */
export function OrganizationGeneral({
  organization,
  logo,
  nameForm,
}: {
  organization: Organization;
  logo: React.ReactNode;
  nameForm: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      {logo}
      {canRename(organization.role) ? (
        nameForm
      ) : (
        <dl className="flex flex-col gap-1 text-sm">
          <dt className="text-muted-foreground">Nome</dt>
          <dd className="break-words">{organization.name}</dd>
        </dl>
      )}
      <p className="text-sm text-muted-foreground">
        Criada em {formatDate(organization.createdAt)}
      </p>
    </div>
  );
}
