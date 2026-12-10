import { Textarea } from '@/components/ui/textarea';
import { FieldFrame, type FieldFrameProps } from './field-frame';

type FormTextareaProps = React.ComponentProps<typeof Textarea> &
  FieldFrameProps;

/** A labelled text of many lines of a form, with its error under it. */
export function FormTextarea({
  id,
  label,
  description,
  error,
  ...textarea
}: FormTextareaProps) {
  return (
    <FieldFrame id={id} label={label} description={description} error={error}>
      {(control) => <Textarea {...textarea} {...control} />}
    </FieldFrame>
  );
}
