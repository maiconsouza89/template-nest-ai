import { NoticeToast } from '@/components/feedback/notice-toast';
import {
  OTHER_SESSIONS_ENDED_NOTICE,
  PASSWORD_CHANGED_NOTICE,
  PHOTO_REMOVED_NOTICE,
  PHOTO_SAVED_NOTICE,
  PROFILE_SAVED_NOTICE,
  SESSION_ENDED_NOTICE,
} from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';

type Query = Awaited<SearchParams>;

/** What a tab of the account tells after an action redirected to it. */
interface Notice {
  text: string;
}

/** The notice of the query of the page, if any. */
export function noticeOf(query: Query): Notice | null {
  switch (query.notice) {
    case PROFILE_SAVED_NOTICE:
      return { text: 'Perfil salvo' };
    case PHOTO_SAVED_NOTICE:
      return { text: 'Foto salva' };
    case PHOTO_REMOVED_NOTICE:
      return { text: 'Foto removida' };
    case PASSWORD_CHANGED_NOTICE:
      return { text: 'Senha alterada' };
    case SESSION_ENDED_NOTICE:
      return { text: 'Sessão encerrada' };
    case OTHER_SESSIONS_ENDED_NOTICE:
      return { text: 'Outras sessões encerradas' };
    default:
      return null;
  }
}

/**
 * The toast of a tab of the account after an action that succeeded. The
 * rest of the page shows the state of now.
 */
export async function AccountNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const notice = noticeOf(await searchParams);
  return notice && <NoticeToast message={notice.text} params={['notice']} />;
}
