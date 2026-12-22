'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useActionState, useState } from 'react';
import { Alert } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { DangerZoneRow } from '@/components/layout/danger-card';
import { TRANSFER_CARD_ID } from '../transfer-card-id';
import type { Organization } from '../organization';
import { OrganizationActionError } from '../organization-action-error';
import { type LeaveState, leaveOrganizationAction } from './actions';
import { isOnlyOwner } from './only-owner';

const INITIAL_STATE: LeaveState = { values: undefined };

type LeaveProps = { organization: Pick<Organization, 'id' | 'name'> };

/** What leaving does, in the row and in the dialog. */
const consequence = (name: string) =>
  `Você deixa de ver as tarefas e os membros da ${name}. Para voltar, alguém precisa convidar você de novo.`;

const question = (name: string) => `Sair da ${name}?`;

const trigger = <Button variant="outline" size="lg" />;

/**
 * The form of the dialog that confirms leaving: the refusal of the API
 * stays in it. Mounted on each opening, so the refusal of one does not
 * show in the next.
 */
function LeaveForm({ organization }: LeaveProps) {
  const [state, formAction, pending] = useActionState(
    leaveOrganizationAction,
    INITIAL_STATE,
  );
  return (
    <form action={formAction} className="contents">
      <input type="hidden" name="organizationId" value={organization.id} />
      <input type="hidden" name="name" value={organization.name} />
      {state.formError && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <OrganizationActionError
            title="Não foi possível sair da organização"
            state={state}
          />
        </Alert>
      )}
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction
          type="submit"
          variant="destructive"
          disabled={pending}
        >
          {pending && <Spinner />}
          Sair
        </AlertDialogAction>
      </AlertDialogFooter>
    </form>
  );
}

/** The alert dialog that asks before leaving. */
function LeaveDialog({ organization }: LeaveProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger render={trigger}>
        Sair da organização
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          {/* The name of the API: what it leaves. */}
          <AlertDialogTitle>{question(organization.name)}</AlertDialogTitle>
          <AlertDialogDescription>
            {consequence(organization.name)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <LeaveForm organization={organization} />
      </AlertDialogContent>
    </AlertDialog>
  );
}

/**
 * The dialog of the only owner, who cannot leave: what to do before, with
 * the link to the row of transferring the ownership, and nothing that
 * leaves.
 */
function OnlyOwnerDialog({ organization }: LeaveProps) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>Sair da organização</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{question(organization.name)}</DialogTitle>
          <DialogDescription>
            Você é o único proprietário. Transfira a propriedade ou exclua a
            organização antes de sair.
          </DialogDescription>
        </DialogHeader>
        <a
          href={`#${TRANSFER_CARD_ID}`}
          // A link, not the Close of the dialog: that one is a button. 44px
          // tall on the phone, to tap.
          onClick={() => setOpen(false)}
          className="inline-flex items-center self-start font-medium text-primary underline-offset-4 hover:underline max-md:h-11"
        >
          Transferir a propriedade
        </a>
        <DialogFooter showCloseButton />
      </DialogContent>
    </Dialog>
  );
}

/**
 * The row of leaving the organization, for any role, with the button that
 * opens its dialog: the one that confirms it, or, for the only owner, the
 * one that tells why it cannot. The API still refuses the last owner.
 */
export function LeaveOrganization({
  organization,
}: {
  organization: Pick<Organization, 'id' | 'name' | 'role' | 'ownerCount'>;
}) {
  return (
    <DangerZoneRow
      title="Sair da organização"
      description={consequence(organization.name)}
      action={
        isOnlyOwner(organization) ? (
          <OnlyOwnerDialog organization={organization} />
        ) : (
          <LeaveDialog organization={organization} />
        )
      }
    />
  );
}
