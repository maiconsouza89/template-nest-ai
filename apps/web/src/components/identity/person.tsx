'use client';

import { type ReactNode, useCallback, useState } from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from 'cn';
import {
  DELETED_ACCOUNT,
  type PersonAccount,
  personName,
} from './person-account';
import { PersonAvatar } from './person-avatar';

// The sizes of a person: in a row of a table, a card or a summary, and in
// the header of the area of the account.
const SIZES = {
  default: { avatar: 'sm', name: 'text-sm', email: 'text-xs' },
  lg: { avatar: 'lg', name: 'text-2xl font-semibold', email: 'text-sm' },
} as const;

/**
 * The `main` of the page around the element of the returned ref, where a
 * tooltip opens: in the body, it would be content outside every landmark;
 * in a cell, the table would cut it.
 */
export function useMainContainer() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  // Stable: a new callback at each render would set the state again.
  const findMain = useCallback(
    (element: HTMLElement | null) =>
      setContainer(element?.closest('main') ?? null),
    [],
  );
  return [container, findMain] as const;
}

/** The whole name, when the person has one, and the email, for a tooltip. */
export function PersonTooltipLines({ person }: { person: PersonAccount }) {
  return (
    <>
      {person.name && <span>{person.name}</span>}
      <span>{person.email}</span>
    </>
  );
}

/**
 * A person, as the author of a task or a member of an organization: the
 * avatar of two letters, the name on top and the email below it, smaller.
 * Without a name, "Sem nome" in gray: never the email in its place. Both
 * lines are cut with an ellipsis when they do not fit and are whole in a
 * tooltip. Without a person, `empty` alone: an account that was deleted, by
 * default, or "Sem responsável". `nameEnd` and `emailEnd`, such as a badge,
 * go at the end of the line of the name and of the email. Without `email`,
 * only the line of the name: the email is still in the tooltip.
 */
export function Person({
  person,
  empty = DELETED_ACCOUNT,
  size = 'default',
  nameEnd,
  emailEnd,
  email = true,
}: {
  person: PersonAccount | null;
  empty?: string;
  size?: keyof typeof SIZES;
  nameEnd?: ReactNode;
  emailEnd?: ReactNode;
  email?: boolean;
}) {
  const [container, findMain] = useMainContainer();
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
          <Line end={nameEnd}>
            <span
              data-slot="person-name"
              className={cn(
                'truncate',
                sizes.name,
                !person.name && 'text-muted-foreground',
              )}
            >
              {personName(person)}
            </span>
          </Line>
          {email && (
            <>
              {' '}
              <Line end={emailEnd}>
                <span
                  data-slot="person-email"
                  className={cn('truncate text-muted-foreground', sizes.email)}
                >
                  {person.email}
                </span>
              </Line>
            </>
          )}
        </TooltipTrigger>
        <TooltipContent
          container={container}
          className="flex flex-col break-all"
        >
          <PersonTooltipLines person={person} />
        </TooltipContent>
      </Tooltip>
    </span>
  );
}

/** A line of a person, with what goes at its end, if anything. */
function Line({ end, children }: { end: ReactNode; children: ReactNode }) {
  if (!end) return children;
  return (
    <span className="flex min-w-0 items-center gap-2">
      {children}
      {end}
    </span>
  );
}
