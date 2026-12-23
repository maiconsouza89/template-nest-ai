import { act, fireEvent, render, screen } from '@testing-library/react';
import { register } from './actions';
import { RegisterForm } from './register-form';

// The Server Action: here, only what it gives back to the form.
vi.mock('./actions', () => ({ register: vi.fn() }));

const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' });

/** The message under the field of `label`, if any. */
const errorOf = (label: string) =>
  document.getElementById(`${field(label).id}-error`)?.textContent;

/** The alert at the top of the form, if any. */
const formAlert = () =>
  document.querySelector<HTMLElement>('[data-slot="alert"]');

const submit = () =>
  act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' })),
  );

const hrefOf = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

describe('RegisterForm', () => {
  beforeEach(() => vi.mocked(register).mockReset());

  it('points at a short password when leaving the field', () => {
    render(<RegisterForm />);
    act(() => field('Senha').focus());
    fireEvent.input(field('Senha'), { target: { value: 'curta' } });

    act(() => field('Email').focus());

    expect(errorOf('Senha')).toBe('Use pelo menos 12 caracteres');
    expect(field('Senha').getAttribute('aria-invalid')).toBe('true');
    // Only the field: the alert lists the fields after an attempt to submit.
    expect(formAlert()).toBeNull();
  });

  it('lists the invalid fields, without sending them', async () => {
    render(<RegisterForm />);
    fireEvent.change(field('Senha'), { target: { value: 'curta' } });

    await submit();

    expect(formAlert()).not.toBeNull();
    expect(hrefOf('Nome: Informe o seu nome')).toBe(`#${field('Nome').id}`);
    expect(hrefOf('Email: Informe seu email')).toBe(`#${field('Email').id}`);
    expect(hrefOf('Senha: Use pelo menos 12 caracteres')).toBe(
      `#${field('Senha').id}`,
    );
    expect(errorOf('Nome')).toBe('Informe o seu nome');
    expect(register).not.toHaveBeenCalled();
  });

  it('leads an email that has an account to the login and to "Esqueci a senha"', async () => {
    vi.mocked(register).mockResolvedValue({
      values: { name: 'Ana Souza', email: 'ana@example.com' },
      formError: 'Já existe uma conta com este email.',
      emailTaken: true,
    });
    render(<RegisterForm />);
    fireEvent.change(field('Nome'), { target: { value: 'Ana Souza' } });
    fireEvent.change(field('Email'), { target: { value: 'ana@example.com' } });
    fireEvent.change(field('Senha'), { target: { value: 'uma-senha-nova' } });

    await submit();

    expect(formAlert()?.textContent).toContain(
      'Já existe uma conta com este email.',
    );
    expect(hrefOf('Entrar')).toBe('/login');
    expect(hrefOf('Esqueci a senha')).toBe('/forgot-password');
  });
});
