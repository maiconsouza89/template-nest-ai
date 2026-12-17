'use client';

import { TASK_LABELS } from '../task-fields';
import {
  FieldSelect,
  type FieldSelectProps,
} from '@/components/form/field-select';
import type { PersonAccount } from '@/components/identity/person-account';
import { personOption } from '@/components/identity/person-option';

/** A member the field offers: the account, its email and its name. */
export type AssigneeOption = PersonAccount & { id: string };

// The choice of no assignee: the form sends it empty.
const NO_ASSIGNEE = { value: '', label: 'Sem responsável' };

/**
 * The field of the assignee of a task: "Sem responsável" and each member of
 * `members`, by the name, or "Sem nome", with the email below it. `defaultValue` is the id of the account, or
 * `null` for no assignee.
 */
export function AssigneeSelect({
  members,
  defaultValue,
  ...props
}: FieldSelectProps & {
  members: readonly AssigneeOption[];
  defaultValue: string | null;
}) {
  const items = [NO_ASSIGNEE, ...members.map(personOption)];
  return (
    <FieldSelect
      {...props}
      label={TASK_LABELS.assigneeId}
      defaultValue={defaultValue ?? ''}
      items={items}
    />
  );
}
