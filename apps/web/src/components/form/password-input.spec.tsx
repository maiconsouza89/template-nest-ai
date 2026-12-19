import { fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { PasswordInput } from './password-input';

function renderInput() {
  render(
    <PasswordInput
      id="password"
      name="password"
      autoComplete="current-password"
      required
      maxLength={1024}
      aria-invalid
      aria-describedby="password-error"
      aria-label="Senha"
    />,
  );
  return screen.getByLabelText('Senha', { selector: 'input' });
}

const toggle = (name: string) => screen.queryByRole('button', { name });

describe('PasswordInput', () => {
  it('hides the password, with "Mostrar senha" not pressed', () => {
    const input = renderInput();

    expect(input.getAttribute('type')).toBe('password');
    expect(toggle('Mostrar senha')?.getAttribute('aria-pressed')).toBe('false');
    expect(toggle('Esconder senha')).toBeNull();
  });

  it('shows the password in text, with "Esconder senha" pressed', () => {
    const input = renderInput();
    fireEvent.change(input, { target: { value: 'senha-da-ana' } });

    fireEvent.click(toggle('Mostrar senha')!);

    expect(input.getAttribute('type')).toBe('text');
    expect((input as HTMLInputElement).value).toBe('senha-da-ana');
    expect(toggle('Esconder senha')?.getAttribute('aria-pressed')).toBe('true');
    expect(toggle('Mostrar senha')).toBeNull();
  });

  it('hides it again', () => {
    const input = renderInput();
    fireEvent.click(toggle('Mostrar senha')!);

    fireEvent.click(toggle('Esconder senha')!);

    expect(input.getAttribute('type')).toBe('password');
    expect(toggle('Mostrar senha')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('passes its props to the field', () => {
    const input = renderInput();

    expect(input.id).toBe('password');
    expect(input.getAttribute('name')).toBe('password');
    expect(input.getAttribute('autocomplete')).toBe('current-password');
    expect(input.hasAttribute('required')).toBe(true);
    expect(input.getAttribute('maxlength')).toBe('1024');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('password-error');
  });

  it('has a button that is no field of the form: no name, not a submit', () => {
    renderInput();

    const button = toggle('Mostrar senha')!;
    expect(button.hasAttribute('name')).toBe(false);
    expect(button.getAttribute('type')).toBe('button');
  });

  it('keeps the focus in the field on a click of the button', () => {
    renderInput();

    // `false`: the default of the press, taking the focus, was prevented.
    expect(fireEvent.mouseDown(toggle('Mostrar senha')!)).toBe(false);
  });

  it('has no button in the HTML of the server: without JavaScript, a plain password field', () => {
    const html = renderToString(
      <PasswordInput id="password" name="password" />,
    );

    expect(html).toContain('type="password"');
    expect(html).not.toContain('<button');
  });
});
