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
import { Spinner } from '@/components/ui/spinner';
import type { Invitation } from '../organization';
import type { InvitationActions } from './invitation-actions';

/**
 * The menu "⋯" of the row of `invitation`, with the `actions` the account
 * that sees it may take: "Reenviar" sends it again, "Cancelar convite"
 * asks for the dialog. Nothing without an action. Disabled while an
 * invitation is sent again, with the spinner in the row of `sending`. The
 * menu opens in `container`, an element of the page outside the table: in
 * the body, it would be content outside every landmark; in a cell, the
 * table would cut it.
 */
export function InvitationMenu({
  invitation,
  actions,
  container,
  disabled,
  sending,
  onResend,
  onCancel,
}: {
  invitation: Invitation;
  actions: InvitationActions;
  container: React.RefObject<HTMLElement | null>;
  disabled: boolean;
  sending: boolean;
  onResend: () => void;
  onCancel: () => void;
}) {
  if (!actions.resend && !actions.cancel) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon' }),
          'max-md:size-11',
        )}
        aria-label={`Ações do convite para ${invitation.email}`}
        disabled={disabled}
      >
        {sending ? <Spinner /> : <EllipsisIcon />}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        container={container}
        align="end"
        className="w-auto min-w-40"
      >
        {actions.resend && (
          <DropdownMenuItem onClick={onResend}>Reenviar</DropdownMenuItem>
        )}
        {actions.cancel && (
          <DropdownMenuItem variant="destructive" onClick={onCancel}>
            Cancelar convite
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
