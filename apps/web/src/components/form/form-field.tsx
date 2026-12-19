import { Input } from '@/components/ui/input';
import { FieldFrame, type FieldFrameProps } from './field-frame';
import { PasswordInput } from './password-input';

type FormFieldProps = React.ComponentProps<typeof Input> & FieldFrameProps;

/**
 * A labelled input of a form, with its error under it. A password one has
 * the button that shows the password.
 */
export function FormField({
  id,
  label,
  description,
  error,
  labelEnd,
  ...input
}: FormFieldProps) {
  return (
    <FieldFrame
      id={id}
      label={label}
      description={description}
      error={error}
      labelEnd={labelEnd}
    >
      {(control) =>
        input.type === 'password' ? (
          <PasswordInput {...input} {...control} />
        ) : (
          <Input {...input} {...control} />
        )
      }
    </FieldFrame>
  );
}
