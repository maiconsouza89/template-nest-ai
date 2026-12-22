'use client';

import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { useHydrated } from '@/hooks/use-hydrated';

type PasswordInputProps = Omit<React.ComponentProps<'input'>, 'type'>;

/**
 * A password field with a button at its end that shows the password in
 * text and hides it again: the Password Input of the Figma. The props go to
 * the field. The button is not a field of the form, and only exists once
 * React hydrated the page: without JavaScript, the field is the plain
 * `type="password"` one.
 */
export function PasswordInput({ className, ...input }: PasswordInputProps) {
  const hydrated = useHydrated();
  const [shown, setShown] = useState(false);
  return (
    <InputGroup className={className}>
      <InputGroupInput {...input} type={shown ? 'text' : 'password'} />
      {hydrated && (
        // As tall as the field, with no padding: the button is a square
        // the height of the field, at its end. On the phone, its touch
        // takes the border of the field too: 44px.
        <InputGroupAddon
          align="inline-end"
          className="self-stretch py-0 pr-0 has-[>button]:mr-0"
        >
          <InputGroupButton
            size="icon-sm"
            className="relative size-auto aspect-square self-stretch max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-0.5"
            aria-label={shown ? 'Esconder senha' : 'Mostrar senha'}
            aria-pressed={shown}
            // A click keeps the focus, and the caret, in the field: the
            // user has not left it, and its check waits. Tab still reaches
            // the button.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setShown((current) => !current)}
          >
            {shown ? <EyeOffIcon /> : <EyeIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
