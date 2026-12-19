'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useActionState } from 'react';
import { FieldSelect } from '@/components/form/field-select';
import { personOption } from '@/components/identity/person-option';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import type { Organization } from '../organization';
import { OrganizationActionError } from '../organization-action-error';
import { type TransferState, transferOwnershipAction } from './actions';
import type { TransferCandidate } from './list-transfer-candidates.api';
import { candidateEmailField } from './transfer-form';

const INITIAL_STATE: TransferState = { values: undefined };

interface TransferProps {
  organization: Pick<Organization, 'id' | 'name'>;
  /** The members that may receive the ownership, at least one. */
  candidates: readonly TransferCandidate[];
}

/**
 * The form of the dialog: the new owner, the first candidate at first, and
 * the refusal of the API, which stays in it. Mounted on each opening, so
 * the refusal of one does not show in the next.
 */
function TransferForm({ organization, candidates }: TransferProps) {
  const [state, formAction, pending] = useActionState(
    transferOwnershipAction,
    INITIAL_STATE,
  );
  return (
    <form action={formAction} className="contents">
      <input type="hidden" name="organizationId" value={organization.id} />
      {candidates.map(({ id, email }) => (
        <input
          key={id}
          type="hidden"
          name={candidateEmailField(id)}
          value={email}
        />
      ))}
      {state.formError && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <OrganizationActionError
            title="Não foi possível transferir a propriedade"
            state={state}
          />
        </Alert>
      )}
      <FieldSelect
        label="Novo proprietário"
        name="userId"
        defaultValue={candidates[0].id}
        items={candidates.map(personOption)}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          Transferir
        </Button>
      </DialogFooter>
    </form>
  );
}

/** The button that opens the dialog of the transfer, and the dialog. */
export function TransferOwnershipDialog(props: TransferProps) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="lg" />}>
        Transferir a propriedade
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {`Transferir a propriedade da ${props.organization.name}`}
          </DialogTitle>
          <DialogDescription>
            Quem você escolher vira proprietário, e você passa a ser
            administrador.
          </DialogDescription>
        </DialogHeader>
        <TransferForm {...props} />
      </DialogContent>
    </Dialog>
  );
}
