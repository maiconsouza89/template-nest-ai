import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { FieldFrame, type FieldFrameProps } from './field-frame';

type FormSelectProps = Omit<
  React.ComponentProps<typeof NativeSelect>,
  'children'
> &
  FieldFrameProps & {
    /** The choices, in the order they show. */
    options: readonly { value: string; label: string }[];
  };

/**
 * A labelled choice of one of `options` of a form, with its error under
 * it: the `<select>` of the browser.
 */
export function FormSelect({
  id,
  label,
  description,
  error,
  options,
  ...select
}: FormSelectProps) {
  return (
    <FieldFrame id={id} label={label} description={description} error={error}>
      {(control) => (
        // A new one for each `defaultValue`: React only reads it when the
        // `<select>` mounts, and the reset after a form action would put
        // it back in the first one.
        <NativeSelect
          key={String(select.defaultValue)}
          {...select}
          {...control}
        >
          {options.map((option) => (
            <NativeSelectOption key={option.value} value={option.value}>
              {option.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      )}
    </FieldFrame>
  );
}
