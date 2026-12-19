import {
  SettingsCard,
  SettingsCardContent,
} from '@/components/layout/settings-card';
import { type Organization, formatDate } from '../organization';
import { canRename } from '../organization-abilities';

/**
 * The tab General of the organization: the card of its name, with the form
 * that renames it (`nameForm`, which the page composes and which fills the
 * content and the footer of the card), for whom may, and the name as text,
 * with no footer, for the others; and when it was created. The logo is in
 * the header of the area.
 */
export function OrganizationGeneral({
  organization,
  nameForm,
}: {
  organization: Organization;
  nameForm: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6">
      <SettingsCard title="Nome">
        {canRename(organization.role) ? (
          nameForm
        ) : (
          <SettingsCardContent>
            <p className="text-sm break-words">{organization.name}</p>
          </SettingsCardContent>
        )}
      </SettingsCard>
      <p className="text-sm text-muted-foreground">
        Criada em {formatDate(organization.createdAt)}
      </p>
    </div>
  );
}
