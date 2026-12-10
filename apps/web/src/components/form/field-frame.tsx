import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field';

/** What every field of a form has, whatever its control. */
export interface FieldFrameProps {
  id: string;
  label: string;
  /** What the field asks for, shown under it. */
  description?: string;
  error?: string;
}

/** What ties the control of a field to its label, description and error. */
interface ControlProps {
  id: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

/**
 * A field of a form around its control, the one `children` makes of the
 * props it has to have: the label over it, the description and the error
 * under it.
 */
export function FieldFrame({
  id,
  label,
  description,
  error,
  children,
}: FieldFrameProps & {
  children: (control: ControlProps) => React.ReactNode;
}) {
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby':
          [descriptionId, errorId].filter(Boolean).join(' ') || undefined,
      })}
      {description && (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      )}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}
