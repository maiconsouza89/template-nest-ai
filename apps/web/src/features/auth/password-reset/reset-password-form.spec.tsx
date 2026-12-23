import { act, fireEvent, render, screen } from '@testing-library/react';
import { resetPassword } from './actions';
import { ResetPassword } from './reset-password';
import { ResetPasswordForm } from './reset-password-form';

// The Server Action: here, only what it gives back to the form.
vi.mock('./actions', () => ({ resetPassword: vi.fn() }));

const field = (label: string) =>
  screen.getByLabelText<HTMLInputElement>(label, { selector: 'input' });

const submitButton = () =>
  screen.queryByRole('button', { name: 'Trocar senha' });

/** The link is of no use, and leads to asking for another. */
function expectOfNoUse() {
  expect(screen.getByRole('alert').textContent).toContain(
    'Este link não vale mais',
  );
  expect(
    screen.getByRole('link', { name: 'Pedir outro link' }).getAttribute('href'),
  ).toBe('/forgot-password');
  expect(submitButton()).toBeNull();
}

describe('ResetPasswordForm', () => {
  beforeEach(() => vi.mocked(resetPassword).mockReset());

  it('points at a short password when leaving the field', () => {
    render(<ResetPasswordForm token="any" />);
    act(() => field('Senha nova').focus());
    fireEvent.input(field('Senha nova'), { target: { value: 'curta' } });

    act(() => field('Confirme a senha nova').focus());

    expect(
      document.getElementById(`${field('Senha nova').id}-error`)?.textContent,
    ).toBe('Use pelo menos 12 caracteres');
  });

  it('tells a link with no token is of no use at once', async () => {
    // The page of the link, opened without `?token=`.
    render(await ResetPassword({ searchParams: Promise.resolve({}) }));

    expectOfNoUse();
  });

  it('tells a link the API refused is of no use, and leads to another', async () => {
    vi.mocked(resetPassword).mockResolvedValue({
      values: {},
      invalidLink: true,
    });
    render(<ResetPasswordForm token="used" />);
    for (const label of ['Senha nova', 'Confirme a senha nova']) {
      fireEvent.change(field(label), { target: { value: 'outra-senha-789' } });
    }

    await act(async () => fireEvent.click(submitButton()!));

    expectOfNoUse();
  });
});
