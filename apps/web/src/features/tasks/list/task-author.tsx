'use client';

import { UserIcon } from 'lucide-react';
import {
  PersonTooltipLines,
  useMainContainer,
} from '@/components/identity/person';
import {
  DELETED_ACCOUNT,
  type PersonAccount,
  personName,
} from '@/components/identity/person-account';
import { PersonAvatar } from '@/components/identity/person-avatar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from 'cn';
import { ABOVE_TASK_LINK } from './task-list-look';

/** The name of the author of a task, as the cell of the table reads it. */
export const authorLabel = (author: PersonAccount | null) =>
  `Autor: ${author ? personName(author) : DELETED_ACCOUNT}`;
/** The circle of an account that was deleted: dashed, with a person in it. */
function DeletedAvatar() {
  return (
    <span
      aria-hidden="true"
      data-slot="deleted-avatar"
      className="flex size-6 shrink-0 items-center justify-center rounded-full border border-dashed border-muted-foreground text-muted-foreground"
    >
      <UserIcon className="size-3.5" />
    </span>
  );
}

/**
 * The author of a task in the table: only the avatar, the name and the
 * email in a tooltip, as the `Person` has them; an account that was
 * deleted, as a dashed circle, "Conta excluída" in the tooltip. Above the
 * link that covers the row, for the pointer to reach it, and in the order
 * of the tab, for the keyboard to reach the tooltip; its click still opens
 * the task, passed to the link by the row (`TaskTable`).
 */
export function TaskAuthor({ author }: { author: PersonAccount | null }) {
  const [container, findMain] = useMainContainer();
  return (
    <span
      ref={findMain}
      className={cn(ABOVE_TASK_LINK, 'inline-flex align-middle')}
    >
      <Tooltip>
        <TooltipTrigger
          render={
            <span
              role="img"
              aria-label={author ? personName(author) : DELETED_ACCOUNT}
              tabIndex={0}
              className="flex rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          }
        >
          {author ? (
            <PersonAvatar person={author} size="sm" />
          ) : (
            <DeletedAvatar />
          )}
        </TooltipTrigger>
        <TooltipContent
          container={container}
          className="flex flex-col break-all"
        >
          {author ? <PersonTooltipLines person={author} /> : DELETED_ACCOUNT}
        </TooltipContent>
      </Tooltip>
    </span>
  );
}

/**
 * The assignee of a task in the list of the phone: only the avatar, the
 * name for who does not see it; nothing in sight without one. The avatar is
 * positioned and comes after the stretched link of the item, so it would
 * take the tap; without pointer events, the tap goes through to the link.
 */
export function TaskAssigneeAvatar({
  assignee,
}: {
  assignee: PersonAccount | null;
}) {
  if (!assignee) return <span className="sr-only">Sem responsável</span>;
  return (
    <span className="pointer-events-none flex shrink-0">
      <PersonAvatar person={assignee} size="sm" />
      <span className="sr-only">Responsável: {personName(assignee)}</span>
    </span>
  );
}
