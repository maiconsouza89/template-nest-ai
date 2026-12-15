import { cn } from 'cn';
import type { Route } from 'next';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { ACTION_CLASS, ACTIONS_CLASS } from './action-class';
import type { InvitationPreviewResult } from './preview-invitation.api';

/**
 * What a page of an invitation shows when the preview has none: one no
 * longer valid, the limit of the API, or the API not answering, with a link
 * to `href`, the page itself, to try again.
 */
export function InvitationUnavailable({
  result,
  href,
}: {
  result: Exclude<InvitationPreviewResult, { status: 'pending' }>;
  href: Route;
}) {
  const [title, description] =
    result.status === 'invalid'
      ? ['Este convite não vale mais', 'Peça um novo a quem convidou.']
      : result.status === 'limited'
        ? ['Não foi possível abrir o convite', result.message]
        : [
            'Não foi possível carregar o convite agora.',
            'Tente de novo em instantes.',
          ];
  const alert = (
    <Alert variant="destructive">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{description}</AlertDescription>
    </Alert>
  );
  if (result.status !== 'unavailable') return alert;
  return (
    <div className={ACTIONS_CLASS}>
      {alert}
      {/* Not a `<Link>`: a document load renders the page again on the
        server, without JavaScript too, and `/register?invitation=` is
        served by a rewrite the router of the browser does not know. */}
      <a href={href} className={cn(buttonVariants(), ACTION_CLASS)}>
        Tentar de novo
      </a>
    </div>
  );
}
