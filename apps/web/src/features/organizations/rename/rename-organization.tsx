import type { Organization } from '../organization';
import { RenameOrganizationForm } from './rename-organization-form';

const HEADING_ID = 'organization-rename';

/** The section that renames the organization. */
export function RenameOrganization({
  organization,
}: {
  organization: Organization;
}) {
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-2">
      <h2 id={HEADING_ID} className="text-xl font-semibold">
        Nome da organização
      </h2>
      <RenameOrganizationForm organization={organization} />
    </section>
  );
}
