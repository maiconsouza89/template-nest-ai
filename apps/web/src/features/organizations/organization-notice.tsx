import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { type Problem, problemMessage } from '@/lib/api/problems';
import {
  ACTION_REFUSED_NOTICE,
  INVITATION_CANCELLED_NOTICE,
  INVITATION_RESENT_NOTICE,
  INVITATION_SENT_NOTICE,
  LOGO_REMOVED_NOTICE,
  LOGO_SAVED_NOTICE,
  MEMBER_REMOVED_NOTICE,
  ORGANIZATION_CREATED_NOTICE,
  ORGANIZATION_SAVED_NOTICE,
  OWNERSHIP_TRANSFERRED_NOTICE,
  ROLE_CHANGED_NOTICE,
} from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';
import { ORGANIZATION_PROBLEMS } from './organization-problems';

type Query = Awaited<SearchParams>;

/** What the page tells after a confirmed action redirected to it. */
type Notice =
  | { variant: 'success'; text: string }
  | { variant: 'error'; text: string; unverified: boolean };

// A value of the query, when it is one: the same name may come many times.
const single = (value: Query[string]) =>
  typeof value === 'string' ? value : undefined;

/** The text of the problem of `code`, about the member of `email`. */
function refusalText(code: string | undefined, email: string | undefined) {
  if (code === 'member_not_found' && email) {
    return `${email} não está mais na organização.`;
  }
  // Only the code goes in the query: the `detail` of the API never shows.
  const problem = { type: `/problems/${code}` } as Problem;
  return problemMessage(code ? problem : undefined, ORGANIZATION_PROBLEMS);
}

/** The notice of the query of the page, if any. */
export function noticeOf(query: Query): Notice | null {
  const email = single(query.email);
  switch (single(query.notice)) {
    case MEMBER_REMOVED_NOTICE:
      return email
        ? { variant: 'success', text: `${email} foi removido da organização` }
        : null;
    case ACTION_REFUSED_NOTICE: {
      const code = single(query.problem);
      return {
        variant: 'error',
        text: refusalText(code, email),
        unverified: code === 'email_unverified',
      };
    }
    case ROLE_CHANGED_NOTICE:
      return email
        ? { variant: 'success', text: `Papel de ${email} alterado` }
        : null;
    case ORGANIZATION_CREATED_NOTICE: {
      const name = single(query.name);
      return name
        ? { variant: 'success', text: `Organização ${name} criada` }
        : null;
    }
    case ORGANIZATION_SAVED_NOTICE:
      return { variant: 'success', text: 'Organização salva' };
    case LOGO_SAVED_NOTICE:
      return { variant: 'success', text: 'Logo salvo' };
    case LOGO_REMOVED_NOTICE:
      return { variant: 'success', text: 'Logo removido' };
    case INVITATION_CANCELLED_NOTICE:
      return email
        ? { variant: 'success', text: `Convite para ${email} cancelado` }
        : null;
    case INVITATION_SENT_NOTICE:
      return email
        ? { variant: 'success', text: `Convite enviado para ${email}` }
        : null;
    case INVITATION_RESENT_NOTICE:
      return email
        ? { variant: 'success', text: `Convite reenviado para ${email}` }
        : null;
    case OWNERSHIP_TRANSFERRED_NOTICE:
      return email
        ? {
            variant: 'success',
            text: `A propriedade foi transferida para ${email}`,
          }
        : null;
    default:
      return null;
  }
}

/**
 * The alert of the page after a confirmed action: its success, or why the
 * API refused it. The rest of the page shows the state of now.
 */
export async function OrganizationNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const notice = noticeOf(await searchParams);
  if (!notice) return null;
  if (notice.variant === 'success') {
    return (
      <Alert role="status">
        <CircleCheckIcon />
        <AlertTitle>{notice.text}</AlertTitle>
      </Alert>
    );
  }
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{notice.text}</AlertTitle>
      {notice.unverified && (
        <AlertDescription>
          <Link href="/account">Ir para a conta</Link>
        </AlertDescription>
      )}
    </Alert>
  );
}
