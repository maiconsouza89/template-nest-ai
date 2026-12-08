import type { components } from '@/lib/api/schema';

export type InvitationPreview =
  components['schemas']['InvitationPreviewResponse'];

// As the email of the invitation names them.
const ROLE_LABELS: Record<InvitationPreview['role'], string> = {
  admin: 'administrador',
  member: 'membro',
};

/** The role of an invitation, as the page shows it. */
export const roleLabel = (role: InvitationPreview['role']) => ROLE_LABELS[role];
