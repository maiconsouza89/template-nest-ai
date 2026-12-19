'use client';

import { EllipsisIcon } from 'lucide-react';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Member } from '../organization';
import type { MemberActions } from './member-actions';

/** A dialog the menu of a member opens. */
export type MemberDialogKind = 'change-role' | 'remove';

/**
 * The menu "⋯" of the row of `member`, with the `actions` the account that
 * sees it may take; each item tells `onChoose` which dialog to open.
 * Nothing without an action. The menu opens in `container`, an element of
 * the page outside the table: in the body, it would be content outside
 * every landmark; in a cell, the table would cut it.
 */
export function MemberMenu({
  member,
  actions,
  container,
  onChoose,
}: {
  member: Member;
  actions: MemberActions;
  container: React.RefObject<HTMLElement | null>;
  onChoose: (kind: MemberDialogKind) => void;
}) {
  if (!actions.changeRole && !actions.remove) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'max-md:size-11',
        )}
        aria-label={`Ações de ${member.email}`}
      >
        <EllipsisIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        container={container}
        align="end"
        className="w-auto min-w-40"
      >
        {actions.changeRole && (
          <DropdownMenuItem onClick={() => onChoose('change-role')}>
            Mudar papel
          </DropdownMenuItem>
        )}
        {actions.remove && (
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onChoose('remove')}
          >
            Remover da organização
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
