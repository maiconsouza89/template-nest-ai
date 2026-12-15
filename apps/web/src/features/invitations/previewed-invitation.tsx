import { connection } from 'next/server';
import { getRequestApi } from '@/lib/api/request-api';
import { invitationRegisterPath } from '@/lib/navigation';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import type { InvitationPreview } from './invitation';
import { InvitationUnavailable } from './invitation-unavailable';
import { previewInvitation } from './preview-invitation.api';

interface PreviewedInvitationProps {
  searchParams: SearchParams;
  /** What the page shows of a pending invitation. */
  children: (invitation: {
    token: string;
    preview: InvitationPreview;
  }) => React.ReactNode;
}

/**
 * The invitation of the `invitation` of the URL, asked to the API on every request
 * without spending it, for a page that another feature renders: what
 * `children` makes of it, or why there is none.
 */
export async function PreviewedInvitation({
  searchParams,
  children,
}: PreviewedInvitationProps) {
  await connection();
  const token = await tokenOf(searchParams, 'invitation');
  const result = await previewInvitation(await getRequestApi(), token);
  return result.status === 'pending' ? (
    children({ token, preview: result.preview })
  ) : (
    <InvitationUnavailable
      result={result}
      href={invitationRegisterPath(token)}
    />
  );
}
