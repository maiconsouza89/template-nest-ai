import Link from 'next/link';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { StepState } from './step-fields';

/**
 * The error of the form of a step, for its `FormAlert`: with the link to
 * the account when its email is not verified. Only when there is one:
 * `FormAlert` shows nothing without children.
 */
export function StepFormError({
  title,
  state,
}: {
  title: string;
  state: StepState<string, unknown>;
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
