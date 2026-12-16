'use client';

import { useCallback, useState } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from 'cn';
import { type PersonAccount, personName } from './person-account';
import { PersonAvatar } from './person-avatar';

// The sizes of a person: in a row of a table, a card or a summary, and in
// the header of the area of the account.
const SIZES = {
  default: { avatar: 'sm', name: 'text-sm', email: 'text-xs' },
  lg: { avatar: 'lg', name: 'text-2xl font-semibold', email: 'text-sm' },
} as const;

/**
 * A person, as the author of a task or a member of an organization: the
 * avatar of two letters, the name on top and the email below it, smaller.
 * Without a name, "Sem nome" in gray: never the email in its place. Both
 * lines are cut with an ellipsis when they do not fit and are whole in a
 * tooltip. Without a person, `empty` alone: an account that was deleted, by
 * default, or "Sem responsável".
 */
export function Person({
  person,
  empty = 'Conta excluída',
  size = 'default',
}: {
  person: PersonAccount | null;
  empty?: string;
  size?: keyof typeof SIZES;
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
  const sizes = SIZES[size];
  if (!person) {
    return (
      <span className={cn('text-muted-foreground', sizes.name)}>{empty}</span>
    );
  }
  return (
    <span ref={findMain} className="flex min-w-0 items-center gap-2">
      <PersonAvatar person={person} size={sizes.avatar} />
      <Tooltip>
        {/* Text, not a button: nothing to do on a click. In the order of
            the tab, for the keyboard to reach the whole lines too. */}
        <TooltipTrigger
          render={
            <span
              tabIndex={0}
              className="flex min-w-0 flex-col rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          }
        >
          <span
            data-slot="person-name"
            className={cn(
              'truncate',
              sizes.name,
              !person.name && 'text-muted-foreground',
            )}
          >
            {personName(person)}
          </span>{' '}
          <span
            data-slot="person-email"
            className={cn('truncate text-muted-foreground', sizes.email)}
          >
            {person.email}
          </span>
        </TooltipTrigger>
        <TooltipContent
          container={container}
          className="flex flex-col break-all"
        >
          {person.name && <span>{person.name}</span>}
          <span>{person.email}</span>
        </TooltipContent>
      </Tooltip>
    </span>
  );
}
