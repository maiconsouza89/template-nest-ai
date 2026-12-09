import { type Organization, roleLabel } from '../organization';

/** The name of the organization, and the role in it of who sees it. */
export function OrganizationHeader({
  organization,
}: {
  organization: Organization;
}) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-3xl font-semibold">{organization.name}</h1>
      <p className="text-muted-foreground">
        Seu papel: {roleLabel(organization.role)}
      </p>
    </header>
  );
}
