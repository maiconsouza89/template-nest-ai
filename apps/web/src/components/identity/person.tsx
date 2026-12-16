'use client';

import { useCallback, useState } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

/** A person: an account, by its id and its email. */
export interface PersonAccount {
  id: string;
  email: string;
}

/**
 * A person, as the author of a task or a member of an organization: an
 * avatar with the initial of the email, and the email, cut with an ellipsis
 * when it does not fit and whole in a tooltip. Without a person, `empty`
 * alone, as "Sem responsável".
 */
export function Person({
  person,
  empty,
}: {
  person: PersonAccount | null;
  empty?: string;
}) {
  // The tooltip opens in the `main` of the page: in the body, it would be
  // content outside every landmark; in a cell, the table would cut it.
  const [container, setContainer] = useState<HTMLElement | null>(null);
  // Stable: a new callback at each render would set the state again.
  const findMain = useCallback(
    (span: HTMLSpanElement | null) =>
      setContainer(span?.closest('main') ?? null),
    [],
  );
  if (!person) return <span className="text-muted-foreground">{empty}</span>;
  return (
    <span ref={findMain} className="flex min-w-0 items-center gap-2">
      {/* The initial repeats the email: only the email is read. */}
      <Avatar size="sm" aria-hidden="true">
        <AvatarFallback>{person.email[0].toUpperCase()}</AvatarFallback>
      </Avatar>
      <Tooltip>
        {/* Text, not a button: nothing to do on a click. In the order of
            the tab, for the keyboard to reach the whole email too. */}
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              className="min-w-0 truncate rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          }
        >
          {person.email}
        </TooltipTrigger>
        <TooltipContent container={container} className="break-all">
          {person.email}
        </TooltipContent>
      </Tooltip>
    </span>
  );
}
