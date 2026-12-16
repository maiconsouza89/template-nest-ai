'use client';

import { useId, useRef } from 'react';
import { FieldFrame } from '@/components/form/field-frame';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export interface FieldSelectProps {
  /** For the link of the alert at the top of the form. */
  id?: string;
  name: string;
  error?: string;
}

/**
 * A labelled choice of one of `items` of a form, with its error under it:
 * the Select of the design, which sends the value of the choice with the
 * form, by `name`.
 */
export function FieldSelect({
  id,
  label,
  name,
  defaultValue,
  error,
  items,
  onValueChange,
}: FieldSelectProps & {
  label: string;
  defaultValue: string;
  /** The choices, in the order they show. */
  items: readonly { value: string; label: string }[];
  /** Told the value of each choice, for what the form shows by it. */
  onValueChange?: (value: string) => void;
}) {
  const generatedId = useId();
  // The list opens inside the field: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLDivElement>(null);
  return (
    <div ref={container} className="contents">
      <FieldFrame id={id ?? generatedId} label={label} error={error}>
        {(control) => (
          <Select
            name={name}
            defaultValue={defaultValue}
            items={items}
            onValueChange={(value) => onValueChange?.(value as string)}
          >
            <SelectTrigger
              {...control}
              // "Sem responsável" is a choice, not a placeholder.
              className="w-full data-placeholder:text-foreground"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent container={container}>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </FieldFrame>
    </div>
  );
}
