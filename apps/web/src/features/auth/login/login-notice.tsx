import { CircleCheckIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import {
  ACCOUNT_DELETED_NOTICE,
  PASSWORD_RESET_NOTICE,
  REGISTERED_NOTICE,
} from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';

// What the login tells by the notice of the redirect that led to it.
const NOTICES = new Map([
  // Who has just signed up and was not signed in, as when the API limits
  // the logins: the account exists.
  [REGISTERED_NOTICE, 'Conta criada. Entre com sua senha'],
  // Who has just set a new password: the reset does not sign in.
  [PASSWORD_RESET_NOTICE, 'Senha alterada. Entre com a senha nova'],
  // Who has just deleted the account: the session went with it.
  [ACCOUNT_DELETED_NOTICE, 'Sua conta foi excluída'],
]);

/** The success alert of the login, when the page was reached with one. */
export async function LoginNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { notice } = await searchParams;
  // A `Map`, not an object: `?notice=__proto__` finds nothing.
  const title = typeof notice === 'string' ? NOTICES.get(notice) : undefined;
  return title ? (
    <Alert role="status">
      <CircleCheckIcon />
      <AlertTitle>{title}</AlertTitle>
    </Alert>
  ) : null;
}
