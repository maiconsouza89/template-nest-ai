'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useActionState, useId, useState } from 'react';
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
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { DangerZoneRow } from '@/components/layout/danger-card';
import type { Organization } from '../organization';
import { canManageOwnership } from '../organization-abilities';
import { OrganizationActionError } from '../organization-action-error';
import { type DeleteState, deleteOrganizationAction } from './actions';

const INITIAL_STATE: DeleteState = { values: undefined };

type DeleteProps = { organization: Pick<Organization, 'id' | 'name'> };

/**
 * The form of the dialog: the field where the name is typed, and the
 * refusal of the API, which stays in it. "Excluir" waits for the name
 * exactly, letter by letter. Mounted on each opening, so the name typed and
 * the refusal of one do not show in the next.
 */
function DeleteForm({ organization }: DeleteProps) {
  const [state, formAction, pending] = useActionState(
    deleteOrganizationAction,
    INITIAL_STATE,
  );
  const [typed, setTyped] = useState('');
  const fieldId = useId();
  return (
    <form action={formAction} className="contents">
      <input type="hidden" name="organizationId" value={organization.id} />
      <input type="hidden" name="name" value={organization.name} />
      {state.formError && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <OrganizationActionError
            title="Não foi possível excluir a organização"
            state={state}
          />
        </Alert>
      )}
      <Field>
        <FieldLabel htmlFor={fieldId}>
          {`Digite ${organization.name} para confirmar`}
        </FieldLabel>
        {/* Only the browser checks it: the API does not get the name. */}
        <Input
          id={fieldId}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          type="submit"
          variant="destructive"
          disabled={pending || typed !== organization.name}
        >
          {pending && <Spinner />}
          Excluir
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * The row of deleting the organization, for an owner only, with the
 * button that opens its dialog, which asks for the name of the
 * organization: the tasks of every member go with it.
 */
export function DeleteOrganization({
  organization,
}: {
  organization: Pick<Organization, 'id' | 'name' | 'role'>;
}) {
  if (!canManageOwnership(organization.role)) return null;
  return (
    <DangerZoneRow
      title="Excluir a organização"
      description={`Apaga a ${organization.name}, com as tarefas, os membros e os convites, para sempre. Não dá para desfazer.`}
      action={
        <Dialog>
          <DialogTrigger render={<Button variant="destructive" size="lg" />}>
            Excluir a organização
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{`Excluir a ${organization.name}?`}</DialogTitle>
              <DialogDescription>
                {`As tarefas, os membros e os convites da ${organization.name} serão apagados para sempre. Não dá para desfazer.`}
              </DialogDescription>
            </DialogHeader>
            <DeleteForm organization={organization} />
          </DialogContent>
        </Dialog>
      }
    />
  );
}
