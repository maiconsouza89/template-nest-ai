import { connection } from 'next/server';
import { OrganizationHeader } from './organization-header';
import { OrganizationTabs } from './organization-tabs';
import { readOrganization } from './read-organization';

/**
 * The area of the organization of the URL: its header and its tabs around
 * the page of the tab. When the organization did not come, only the page,
 * which tells why, goes to the login or is not found.
 */
export async function OrganizationArea({
  params,
  children,
}: {
  params: Promise<{ organizationId: string }>;
  children: React.ReactNode;
}) {
  await connection();
  const { organizationId } = await params;
  const reading = await readOrganization(organizationId);
  if (reading.status !== 'found') return children;
  const { organization } = reading;
  return (
    <div className="flex flex-col gap-6">
      <OrganizationHeader organization={organization} />
      <OrganizationTabs
        organizationId={organization.id}
        role={organization.role}
      />
      {children}
    </div>
  );
}
