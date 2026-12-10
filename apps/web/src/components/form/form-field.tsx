import { Input } from '@/components/ui/input';
import { FieldFrame, type FieldFrameProps } from './field-frame';

type FormFieldProps = React.ComponentProps<typeof Input> & FieldFrameProps;

/** A labelled input of a form, with its error under it. */
export function FormField({
  id,
  label,
  description,
  error,
  ...input
}: FormFieldProps) {
  return (
    <FieldFrame id={id} label={label} description={description} error={error}>
      {(control) => <Input {...input} {...control} />}
    </FieldFrame>
  );
}
