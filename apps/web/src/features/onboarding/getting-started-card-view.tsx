import { XIcon } from 'lucide-react';
import Link from 'next/link';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import {
  GETTING_STARTED_STEPS,
  type GettingStartedStep,
  gettingStartedPath,
} from '@/lib/navigation';

/** What the card says is left, by the first step left. */
const LEFT: Record<GettingStartedStep, string> = {
  organization: 'Falta: nomear a organização',
  invitations: 'Falta: convidar o time',
  task: 'Falta: criar a primeira tarefa',
};

// The close button: 28px on the computer, 44px to touch on the phone.
const CLOSE_SIZE = 'size-11 md:size-7';

/**
 * The card "Primeiros passos" of the sidebar: the whole card is a link to
 * the first step left, with how many are done, a bar of the progress and
 * the step left. Named by its title only, with the count and the step
 * left as its description, hidden from the name: the links of the empty
 * list of the tasks also say what is left, and a name that is not all of
 * the visible text has to be in it (WCAG 2.5.3). The close button cannot be in the link, so its form lies over the
 * corner of the header, where the link keeps a space of its size. With
 * the sidebar collapsed to its icons, the card leaves.
 */
export function GettingStartedCardView({
  done,
  next,
  organizationId,
  closeAction,
}: {
  done: number;
  next: GettingStartedStep;
  organizationId: string;
  closeAction: (formData: FormData) => Promise<void>;
}) {
  const id = useId();
  const total = GETTING_STARTED_STEPS.length;
  return (
    <div className="relative group-data-[collapsible=icon]:hidden">
      <Link
        href={gettingStartedPath(next)}
        aria-describedby={`${id}-count ${id}-left`}
        className="flex flex-col gap-2 rounded-lg border bg-background py-3 pr-2 pl-3 outline-none transition-colors hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex items-center gap-2">
          <span className="min-w-0 flex-1 text-sm font-medium text-foreground">
            Primeiros passos
          </span>
          <span
            id={`${id}-count`}
            aria-hidden
            className="text-xs whitespace-nowrap text-muted-foreground"
          >
            {done} de {total}
          </span>
          <span aria-hidden className={`${CLOSE_SIZE} shrink-0`} />
        </span>
        <span aria-hidden className="h-1.5 overflow-hidden rounded-sm bg-muted">
          <span
            data-slot="progress-value"
            className="block h-full rounded-sm bg-primary"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </span>
        <span
          id={`${id}-left`}
          aria-hidden
          className="text-[13px] leading-5 text-muted-foreground"
        >
          {LEFT[next]}
        </span>
      </Link>
      <form action={closeAction} className="absolute top-3 right-2 flex">
        <input type="hidden" name="organizationId" value={organizationId} />
        <Button
          type="submit"
          variant="ghost"
          size="icon-sm"
          aria-label="Fechar primeiros passos"
          className={CLOSE_SIZE}
        >
          <XIcon aria-hidden className="size-4" />
        </Button>
      </form>
    </div>
  );
}
