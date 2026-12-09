import Link from 'next/link';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { OrganizationActionState } from './organization-problems';

/**
 * The error of the form of an action, for the `FormAlert` of it: with the
 * link to the account when its email is not verified. Only when there is
 * one: `FormAlert` shows nothing without children.
 */
export function OrganizationActionError({
  title,
  state,
}: {
  title: string;
  state: OrganizationActionState<string, unknown>;
}) {
  return (
    <>
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        {state.formError}
        {state.unverified && (
          <>
            {' '}
            <Link href="/account">Ir para a conta</Link>
          </>
        )}
      </AlertDescription>
    </>
  );
}
