import { act, fireEvent, render, screen } from '@testing-library/react';
import { login } from './actions';
import { LoginForm } from './login-form';

// The Server Action: here, only whether the form calls it.
vi.mock('./actions', () => ({ login: vi.fn() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(),
}));

const email = () => screen.getByLabelText<HTMLInputElement>('Email');
const password = () =>
  screen.getByLabelText<HTMLInputElement>('Senha', { selector: 'input' });

/** The message under the field of `input`, if any. */
const errorOf = (input: HTMLInputElement) =>
  document.getElementById(`${input.id}-error`)?.textContent;

/** The alert at the top of the form, if any. */
const formAlert = () =>
  document.querySelector<HTMLElement>('[data-slot="alert"]');

describe('LoginForm', () => {
  beforeEach(() => vi.mocked(login).mockClear());

  it('points at an invalid field, without the bubbles of the browser nor sending it', async () => {
    render(<LoginForm />);
    fireEvent.change(password(), { target: { value: 'senha-da-ana-123' } });

    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Entrar' })),
    );

    expect(errorOf(email())).toBe('Informe seu email');
    expect(email().getAttribute('aria-invalid')).toBe('true');
    expect(formAlert()).not.toBeNull();
    expect(
      screen
        .getByRole('link', { name: 'Email: Informe seu email' })
        .getAttribute('href'),
    ).toBe(`#${email().id}`);
    // What turns the bubbles off: the browser does not validate on submit.
    expect(email().form?.noValidate).toBe(true);
    expect(login).not.toHaveBeenCalled();
  });

  it('shows the message of a field when leaving it, not while typing', () => {
    render(<LoginForm />);
    act(() => email().focus());

    fireEvent.input(email(), { target: { value: 'ana@' } });

    expect(errorOf(email())).toBeUndefined();

    act(() => password().focus());

    expect(errorOf(email())).toBe('Informe um email válido');
    // Only the field: the alert lists the fields after an attempt to submit.
    expect(formAlert()).toBeNull();
  });

  it('has "Esqueci a senha" between the email and the password', () => {
    render(<LoginForm />);

    const forgot = screen.getByRole('link', { name: 'Esqueci a senha' });
    const inOrder = [
      ...document.querySelectorAll<HTMLElement>('input, a'),
    ].filter((element) => [email(), forgot, password()].includes(element));
    expect(inOrder).toEqual([email(), forgot, password()]);
  });

  it('CA-33 (007-layout-moderno): "Esconder senha" hides the password again, keeping it', () => {
    render(<LoginForm />);
    fireEvent.change(password(), { target: { value: 'senha-da-ana' } });
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar senha' }));
    expect(password().type).toBe('text');

    fireEvent.click(screen.getByRole('button', { name: 'Esconder senha' }));

    expect(password().type).toBe('password');
    expect(password().value).toBe('senha-da-ana');
    expect(
      screen
        .getByRole('button', { name: 'Mostrar senha' })
        .getAttribute('aria-pressed'),
    ).toBe('false');
    expect(screen.queryByRole('button', { name: 'Esconder senha' })).toBeNull();
  });
});
