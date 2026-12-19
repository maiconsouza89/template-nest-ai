'use client';

import { PlusIcon } from 'lucide-react';
import { useActionState } from 'react';
import { FieldSelect } from '@/components/form/field-select';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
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
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { type Organization, roleBadgeLabel } from '../organization';
import { invitableRoles } from '../organization-abilities';
import { OrganizationActionError } from '../organization-action-error';
import { inviteAction } from './actions';
import {
  INITIAL_INVITE_STATE,
  INVITE_FIELDS,
  INVITE_LABELS,
  INVITE_LIMITS,
  INVITE_MESSAGES,
  type InviteTab,
} from './invite-form-state';

interface InviteDialogProps {
  organization: Pick<Organization, 'id' | 'name' | 'role'>;
  /** The tab the dialog opens from: the notice of the invitation shows in it. */
  tab: InviteTab;
}

/**
 * The form of the dialog: the email and the role, from the ones the viewer
 * may invite as, and the errors of a refusal, which stay in it. Mounted on
 * each opening, so the error of one try does not show in the next.
 */
function InviteForm({ organization, tab }: InviteDialogProps) {
  const [state, formAction, pending] = useActionState(
    inviteAction,
    INITIAL_INVITE_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: INVITE_FIELDS,
    labels: INVITE_LABELS,
    messages: INVITE_MESSAGES,
  });
  const roles = invitableRoles(organization.role);
  // The role sent, after a refusal; the last, "Membro", at first.
  const role = roles.includes(state.values.role) ? state.values.role : 'member';

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="contents"
    >
      <input type="hidden" name="organizationId" value={organization.id} />
      <input type="hidden" name="tab" value={tab} />
      <FormAlert
        ref={alertRef}
        fieldsTitle="Corrija os campos para convidar"
        links={alertLinks}
      >
        {state.formError && (
          <OrganizationActionError
            title="Não foi possível convidar"
            state={state}
          />
        )}
      </FormAlert>
      <FormField
        {...fieldProps('email')}
        {...INVITE_LIMITS.email}
        type="email"
        autoComplete="off"
        defaultValue={state.values.email}
      />
      <FieldSelect
        // The reset of the form after an answer goes back to the role sent.
        key={role}
        label="Papel"
        name="role"
        defaultValue={role}
        items={roles.map((each) => ({
          value: each,
          label: roleBadgeLabel(each),
        }))}
      />
      <DialogFooter>
        <DialogClose render={<Button variant="outline" size="lg" />}>
          Cancelar
        </DialogClose>
        <Button type="submit" size="lg" disabled={pending}>
          {pending && <Spinner />}
          Convidar
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * The button "Convidar" and the dialog it opens, which invites an email to
 * `organization`. A refusal stays in the dialog; a success shows `tab`
 * again with the notice, which closes it.
 */
export function InviteDialogButton(props: InviteDialogProps) {
  return (
    <Dialog>
      <DialogTrigger render={<Button size="lg" className="max-md:h-11" />}>
        <PlusIcon data-icon="inline-start" />
        Convidar
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          {/* From the API: the organization the person joins. */}
          <DialogTitle>{`Convidar para a ${props.organization.name}`}</DialogTitle>
          <DialogDescription>
            A pessoa recebe um e-mail com o link do convite, que vence em 7
            dias.
          </DialogDescription>
        </DialogHeader>
        <InviteForm {...props} />
      </DialogContent>
    </Dialog>
  );
}
