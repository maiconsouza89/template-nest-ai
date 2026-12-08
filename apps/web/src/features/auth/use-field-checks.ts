'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { FieldErrors, FieldMessages, FormState } from './form-state';

/**
 * The message of a field, read from the validation the browser already
 * does with the attributes of the input. `undefined` when it is valid.
 */
function checkField(
  input: HTMLInputElement,
  messages: FieldMessages,
): string | undefined {
  if (input.validity.valueMissing) return messages.missing;
  // Not `validity.tooShort`: the browser only sets it for what was typed.
  if (input.value.length < input.minLength) {
    return messages.tooShort ?? messages.invalid ?? messages.missing;
  }
  return input.validity.valid
    ? undefined
    : (messages.invalid ?? messages.missing);
}

export interface FieldChecksOptions<Field extends string> {
  /** The last answer of the Server Action of the form. */
  state: FormState<Field, unknown>;
  fields: readonly Field[];
  labels: Record<Field, string>;
  messages: Record<Field, FieldMessages>;
}

/**
 * The errors of the fields of a form, as docs/web/reference/componentes.md
 * describes: the ones the Server Action answered and the ones the browser
 * checks, when the user leaves a field and when the form is submitted, never
 * while typing. The form has `noValidate`: it shows the errors, not the
 * bubbles of the browser.
 */
export function useFieldChecks<Field extends string>({
  state,
  fields,
  labels,
  messages,
}: FieldChecksOptions<Field>) {
  // What the browser checked since the last answer of the server: a field
  // listed here shows this result, even when it is "no error".
  const [checked, setChecked] = useState<FieldErrors<Field>>({});
  // The attempts to submit the browser stopped since that answer: the alert
  // only lists the fields after one.
  const [attempts, setAttempts] = useState(0);
  const [answered, setAnswered] = useState(state);
  if (answered !== state) {
    // A new answer of the server replaces what the browser had checked.
    setAnswered(state);
    setChecked({});
    setAttempts(0);
  }

  const fieldErrors: FieldErrors<Field> = { ...state.fieldErrors, ...checked };
  const listsFields = attempts > 0 || state.fieldErrors !== undefined;
  // Of this form alone: a page the browser left stays in the document,
  // hidden, and two forms have a field with the same name.
  const formId = useId();
  const idOf = (field: Field) => `${formId}-${field}`;

  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // After each attempt, in the browser or answered by the server: the
    // alert, when there is one, is where a screen reader starts.
    alertRef.current?.focus();
  }, [state, attempts]);

  function handleBlur(event: React.FocusEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    // Left for the submit button: the submit checks every field. Or for a
    // link of the form, which leaves the page. A message shown now would
    // move either away from under the click. The best that can be done: a
    // browser that does not focus a clicked element gives no
    // `relatedTarget`.
    const next: unknown = event.relatedTarget;
    if (next instanceof HTMLButtonElement && next.type === 'submit') return;
    if (next instanceof HTMLAnchorElement) return;
    const field = fields.find((name) => name === input.name);
    // The value the server answered about: its error stays, the browser may
    // accept what the API refuses.
    if (!field || input.value === input.defaultValue) return;
    // An empty field is only an error when the form is submitted.
    const message =
      input.value === '' ? undefined : checkField(input, messages[field]);
    setChecked((current) => ({ ...current, [field]: message }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const errors: FieldErrors<Field> = {};
    for (const field of fields) {
      const input = event.currentTarget.elements.namedItem(field);
      errors[field] =
        input instanceof HTMLInputElement
          ? checkField(input, messages[field])
          : undefined;
    }
    if (!fields.some((field) => errors[field])) return;
    // Nothing goes to the server while the browser sees an invalid field.
    event.preventDefault();
    setChecked(errors);
    setAttempts((count) => count + 1);
  }

  return {
    alertRef,
    /** The lines of the alert: empty before an attempt to submit. */
    alertLinks: listsFields
      ? fields
          .filter((field) => fieldErrors[field])
          .map((field) => ({
            href: `#${idOf(field)}`,
            text: `${labels[field]}: ${fieldErrors[field]}`,
          }))
      : [],
    handleSubmit,
    /** The props of the `FormField` of `field`. */
    fieldProps: (field: Field) => ({
      id: idOf(field),
      name: field,
      label: labels[field],
      error: fieldErrors[field],
      required: true,
      onBlur: handleBlur,
    }),
  };
}
