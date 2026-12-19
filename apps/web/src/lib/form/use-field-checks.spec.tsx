import { act, render, screen } from '@testing-library/react';
import { FormField } from '@/components/form/form-field';
import { useFieldChecks } from './use-field-checks';

const STATE = { values: {} };

/**
 * A form with one password field of at least 12 characters, and a link
 * after it.
 */
function PasswordForm() {
  const { fieldProps } = useFieldChecks({
    state: STATE,
    fields: ['password'],
    labels: { password: 'Senha' },
    messages: {
      password: { missing: 'Crie uma senha', tooShort: 'Use 12 ou mais' },
    },
  });
  return (
    <form noValidate>
      <FormField {...fieldProps('password')} type="password" minLength={12} />
      <a href="/forgot-password">Esqueci a senha</a>
    </form>
  );
}

/** Types `value` in the password field and moves the focus to `target`. */
function leaveFor(target: HTMLElement, value: string) {
  const input = screen.getByLabelText<HTMLInputElement>('Senha', {
    selector: 'input',
  });
  act(() => input.focus());
  input.value = value;
  act(() => target.focus());
}

const error = () => document.querySelector('[data-slot="field-error"]');

describe('useFieldChecks', () => {
  it('checks the field when the focus goes, with the keyboard, to its "Mostrar senha"', () => {
    render(<PasswordForm />);

    leaveFor(screen.getByRole('button', { name: 'Mostrar senha' }), 'curta');

    expect(error()?.textContent).toBe('Use 12 ou mais');
  });

  it('checks the field when the focus goes, with the keyboard, to a link', () => {
    render(<PasswordForm />);

    leaveFor(screen.getByRole('link', { name: 'Esqueci a senha' }), 'curta');

    expect(error()?.textContent).toBe('Use 12 ou mais');
  });
});
