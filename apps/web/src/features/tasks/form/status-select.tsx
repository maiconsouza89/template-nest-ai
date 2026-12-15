'use client';

import { statusLabel, TASK_STATUSES } from '../task';
import { TASK_LABELS } from '../task-fields';
import {
  FieldSelect,
  type FieldSelectProps,
} from '@/components/form/field-select';

const STATUS_ITEMS = TASK_STATUSES.map((status) => ({
  value: status,
  label: statusLabel(status),
}));

/** The field of the status of a task, in the form that creates or edits it. */
export function StatusSelect({
  defaultValue,
  ...props
}: FieldSelectProps & { defaultValue: string }) {
  return (
    <FieldSelect
      {...props}
      label={TASK_LABELS.status}
      defaultValue={defaultValue}
      items={STATUS_ITEMS}
    />
  );
}
