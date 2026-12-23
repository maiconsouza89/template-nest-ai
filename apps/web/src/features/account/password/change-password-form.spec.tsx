import { act, fireEvent, render, screen } from '@testing-library/react';
import { changePasswordAction } from './actions';
import { ChangePasswordForm } from './change-password-form';

vi.mock('./actions', () => ({
  changePasswordAction: vi.fn(async () => ({ values: {} })),
}));

const CURRENT = 'senha-da-ana-123';

/** Fills the form and submits it: the messages of the fields, in order. */
async function submit(values: {
  current: string;
  next: string;
  confirmed: string;
}) {
  const { container } = render(<ChangePasswordForm />);
  for (const [label, value] of [
    ['Senha atual', values.current],
    ['Nova senha', values.next],
    ['Confirmar nova senha', values.confirmed],
  ]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  await act(async () =>
    fireEvent.click(screen.getByRole('button', { name: 'Alterar senha' })),
  );
  return [...container.querySelectorAll('[data-slot="field-error"]')].map(
    (error) => error.textContent,
  );
}

describe('ChangePasswordForm', () => {
  beforeEach(() => vi.mocked(changePasswordAction).mockClear());

  it('stops a new password of 11 characters, without sending it', async () => {
    const next = 'a'.repeat(11);

    expect(await submit({ current: CURRENT, next, confirmed: next })).toEqual([
      'Use pelo menos 12 caracteres',
    ]);
    expect(changePasswordAction).not.toHaveBeenCalled();
  });

  it('asks for the empty fields, without sending them', async () => {
    expect(await submit({ current: '', next: '', confirmed: '' })).toEqual([
      'Informe a senha atual',
      'Crie uma senha nova',
      'Confirme a senha nova',
    ]);
    expect(
      screen.getByText('Corrija os campos para alterar a senha'),
    ).toBeDefined();
    expect(changePasswordAction).not.toHaveBeenCalled();
  });
});
