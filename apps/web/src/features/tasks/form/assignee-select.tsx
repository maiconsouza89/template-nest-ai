'use client';

import { TASK_LABELS } from '../task-fields';
import {
  FieldSelect,
  type FieldSelectProps,
} from '@/components/form/field-select';

/** A member the field offers: the account and its email. */
export interface AssigneeOption {
  id: string;
  email: string;
}

// The choice of no assignee: the form sends it empty.
const NO_ASSIGNEE = { value: '', label: 'Sem responsável' };

/**
 * The field of the assignee of a task: "Sem responsável" and each member of
 * `members`, by the email. `defaultValue` is the id of the account, or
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
  const items = [
    NO_ASSIGNEE,
    ...members.map(({ id, email }) => ({ value: id, label: email })),
  ];
  return (
    <FieldSelect
      {...props}
      label={TASK_LABELS.assigneeId}
      defaultValue={defaultValue ?? ''}
      items={items}
    />
  );
}
