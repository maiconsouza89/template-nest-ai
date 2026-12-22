import { CircleAlertIcon } from 'lucide-react';
import Link from 'next/link';
import { ALERT_LINK } from '@/components/feedback/alert-link';
import { NoticeToast } from '@/components/feedback/notice-toast';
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

/**
 * What the page tells after a confirmed action redirected to it. A success
 * also tells the query it is made of.
 */
type Notice =
  | { variant: 'success'; text: string; params: string[] }
  | { variant: 'error'; text: string; unverified: boolean };

/** The success of `text`, made of the notice and of the names of `query`. */
const success = (text: string, ...query: string[]): Notice => ({
  variant: 'success',
  text,
  params: ['notice', ...query],
});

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
        ? success(`${email} foi removido da organização`, 'email')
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
      return email ? success(`Papel de ${email} alterado`, 'email') : null;
    case ORGANIZATION_CREATED_NOTICE: {
      const name = single(query.name);
      return name ? success(`Organização ${name} criada`, 'name') : null;
    }
    case ORGANIZATION_SAVED_NOTICE:
      return success('Organização salva');
    case LOGO_SAVED_NOTICE:
      return success('Logo salvo');
    case LOGO_REMOVED_NOTICE:
      return success('Logo removido');
    case INVITATION_CANCELLED_NOTICE:
      return email ? success(`Convite para ${email} cancelado`, 'email') : null;
    case INVITATION_SENT_NOTICE:
      return email ? success(`Convite enviado para ${email}`, 'email') : null;
    case INVITATION_RESENT_NOTICE:
      return email ? success(`Convite reenviado para ${email}`, 'email') : null;
    case OWNERSHIP_TRANSFERRED_NOTICE:
      return email
        ? success(`A propriedade foi transferida para ${email}`, 'email')
        : null;
    default:
      return null;
  }
}

/**
 * What the page tells after a confirmed action: its success, as a toast, or
 * why the API refused it, in an alert. The rest of the page shows the state
 * of now.
 */
export async function OrganizationNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const notice = noticeOf(await searchParams);
  if (!notice) return null;
  if (notice.variant === 'success') {
    return <NoticeToast message={notice.text} params={notice.params} />;
  }
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{notice.text}</AlertTitle>
      {notice.unverified && (
        <AlertDescription>
          <Link href="/account" className={ALERT_LINK}>
            Ir para a conta
          </Link>
        </AlertDescription>
      )}
    </Alert>
  );
}
