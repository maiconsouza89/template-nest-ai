import { OrganizationAvatar } from '@/components/identity/organization-avatar';
import { ImageUploadBlock } from '@/components/image-upload/image-upload-block';
import type { Organization } from '../organization';
import { canRename } from '../organization-abilities';
import { removeLogoAction, uploadLogoAction } from './actions';

const LABELS = {
  send: 'Enviar logo',
  edit: 'Alterar logo',
  change: 'Trocar logo',
  cropTitle: 'Recortar o logo',
  saveErrorTitle: 'Não foi possível salvar o logo',
};

/**
 * The block of the logo of the organization, in the header of the tab
 * General: the button for whom may rename it, an owner or an admin; the
 * logo alone, with no button, for a member.
 */
export function OrganizationLogo({
  organization,
}: {
  organization: Organization;
}) {
  return (
    <ImageUploadBlock
      kind="logo"
      avatar={<OrganizationAvatar organization={organization} size="xl" />}
      imageUrl={organization.logoUrl}
      labels={LABELS}
      upload={uploadLogoAction.bind(null, organization.id)}
      remove={removeLogoAction.bind(null, organization.id)}
      editable={canRename(organization.role)}
    />
  );
}
