'use client';

import { TriangleAlertIcon } from 'lucide-react';
import { useActionState, useState } from 'react';
import { FieldSelect } from '@/components/form/field-select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import {
  type Member,
  type Organization,
  ORGANIZATION_ROLES,
  type OrganizationRole,
  roleBadgeLabel,
  roleLabel,
} from '../organization';
import { changeRoleAction } from './actions';
import {
  OrganizationDialogError,
  INITIAL_DIALOG_STATE,
} from '../organization-dialog-error';

const ROLE_ITEMS = ORGANIZATION_ROLES.map((role) => ({
  value: role,
  label: roleBadgeLabel(role),
}));

/**
 * The dialog that changes the role of `member` in `organization`: the role
 * in a Select, and "Salvar" once it is another one. In the row of who sees
 * it, `self`, an owner, choosing another role warns what stepping down
 * loses. A refusal stays in the dialog; a success shows the tab again,
 * which closes it.
 */
export function ChangeRoleDialog({
  organization,
  member,
  self,
  open,
  onOpenChange,
}: {
  organization: Pick<Organization, 'id' | 'name'>;
  member: Member;
  self: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [state, formAction, pending] = useActionState(
    changeRoleAction,
    INITIAL_DIALOG_STATE,
  );
  const [role, setRole] = useState<string>(member.role);
  const stepsDown = self && member.role === 'owner' && role !== 'owner';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          {/* From the API: whose role it changes. */}
          <DialogTitle>{`Mudar papel de ${member.email}`}</DialogTitle>
          <DialogDescription>
            {self
              ? `Escolha o seu papel na ${organization.name}.`
              : `Escolha o papel de ${member.email} na ${organization.name}.`}
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="contents">
          <input type="hidden" name="organizationId" value={organization.id} />
          <input type="hidden" name="userId" value={member.userId} />
          <input type="hidden" name="email" value={member.email} />
          <OrganizationDialogError
            title="Não foi possível mudar o papel"
            state={state}
          />
          <FieldSelect
            label="Papel"
            name="role"
            defaultValue={member.role}
            items={ROLE_ITEMS}
            onValueChange={setRole}
          />
          {stepsDown && (
            // A warning of what the choice does, not news: no live region.
            <Alert role="note">
              <TriangleAlertIcon />
              <AlertTitle>Deixar de ser proprietário</AlertTitle>
              <AlertDescription>
                {`Você passa a ser ${roleLabel(role as OrganizationRole)} e deixa de poder mudar papéis, transferir e excluir a ${organization.name}.`}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" size="lg" />}>
              Cancelar
            </DialogClose>
            <Button
              type="submit"
              size="lg"
              disabled={pending || role === member.role}
            >
              {pending && <Spinner />}
              Salvar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
