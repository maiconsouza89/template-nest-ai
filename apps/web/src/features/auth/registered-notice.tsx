import { CircleCheckIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { hasNotice, REGISTERED_NOTICE, type SearchParams } from './notices';

/**
 * What the login tells who has just signed up and was not signed in, as
 * when the API limits the logins: the account exists.
 */
export async function RegisteredNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (await hasNotice(searchParams, REGISTERED_NOTICE)) ? (
    <Alert role="status">
      <CircleCheckIcon />
      <AlertTitle>Conta criada. Entre com sua senha</AlertTitle>
    </Alert>
  ) : null;
}
