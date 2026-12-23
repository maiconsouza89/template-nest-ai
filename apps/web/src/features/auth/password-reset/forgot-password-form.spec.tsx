import { act, fireEvent, render, screen } from '@testing-library/react';
import { requestPasswordReset } from './actions';
import { ForgotPasswordForm } from './forgot-password-form';

// The Server Action: here, only what it gives back to the form.
vi.mock('./actions', () => ({ requestPasswordReset: vi.fn() }));

const SENT =
  'Se houver uma conta com esse email, enviamos um link para redefinir a senha';

const email = () => screen.getByLabelText<HTMLInputElement>('Email');
const error = () => document.getElementById(`${email().id}-error`)?.textContent;

/** The alert at the top of the form, if any. */
const formAlert = () =>
  document.querySelector<HTMLElement>('[data-slot="alert"]');

async function askFor(address: string) {
  fireEvent.change(email(), { target: { value: address } });
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Enviar link' })),
  );
}

describe('ForgotPasswordForm', () => {
  beforeEach(() => {
    vi.mocked(requestPasswordReset)
      .mockReset()
      .mockResolvedValue({ values: { email: 'ana@example.com' }, sent: true });
    render(<ForgotPasswordForm />);
  });

  it('asks for the email, without sending the form', async () => {
    await askFor('');

    expect(error()).toBe('Informe seu email');
    expect(formAlert()).not.toBeNull();
    expect(requestPasswordReset).not.toHaveBeenCalled();
  });

  it('hides the alert of the link sent on a new attempt with an invalid email', async () => {
    await askFor('ana@example.com');
    expect(screen.getByRole('status').textContent).toBe(SENT);

    await askFor('x');

    expect(error()).toBe('Informe um email válido');
    expect(screen.queryByText(SENT)).toBeNull();
    expect(requestPasswordReset).toHaveBeenCalledTimes(1);
  });
});
