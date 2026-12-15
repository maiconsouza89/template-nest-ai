'use client';

import {
  type RefObject,
  useActionState,
  useCallback,
  useRef,
  useSyncExternalStore,
} from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import type { Organization } from '../organization';
import { OrganizationActionError } from '../organization-action-error';
import {
  NAME_FIELDS,
  NAME_LIMITS,
  NAME_LABELS,
  NAME_MESSAGES,
} from '../organization-name';
import { renameOrganizationAction } from './actions';
import { initialRenameState } from './rename-form-state';

/**
 * What the field of `ref` holds now, as typed, even before React hydrated
 * the page or as the browser restored it; `null` in the HTML of the server.
 */
function useFieldValue(ref: RefObject<HTMLInputElement | null>) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const input = ref.current;
      input?.addEventListener('input', onChange);
      return () => input?.removeEventListener('input', onChange);
    },
    [ref],
  );
  return useSyncExternalStore(
    subscribe,
    () => ref.current?.value ?? null,
    () => null,
  );
}

/**
 * The form that renames the organization, with its name in the field. Save
 * waits for a change of the name, once the page is hydrated: in the HTML of
 * the server it is enabled, so the form works without JavaScript. The
 * success is the notice of the page, after the redirect.
 */
export function RenameOrganizationForm({
  organization,
}: {
  organization: Organization;
}) {
  const [state, formAction, pending] = useActionState(
    renameOrganizationAction,
    initialRenameState(organization.name),
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: NAME_FIELDS,
    labels: NAME_LABELS,
    messages: NAME_MESSAGES,
  });
  const field = useRef<HTMLInputElement>(null);
  const unchanged = useFieldValue(field) === organization.name;

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="organizationId" value={organization.id} />
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija o campo para salvar o nome"
          links={alertLinks}
        >
          {state.formError && (
            <OrganizationActionError
              title="Não foi possível salvar o nome"
              state={state}
            />
          )}
        </FormAlert>

        <FormField
          {...fieldProps('name')}
          {...NAME_LIMITS.name}
          autoComplete="organization"
          defaultValue={state.values.name}
          ref={field}
        />

        <Button
          type="submit"
          className="w-40 self-start"
          disabled={pending || unchanged}
        >
          {pending && <Spinner />}
          Salvar
        </Button>
      </FieldGroup>
    </form>
  );
}
