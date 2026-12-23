import { act, fireEvent, render, screen } from '@testing-library/react';
import { verifyEmail } from './actions';
import type { VerifyEmailState } from './email-verification-state';
import { VerifyEmailForm } from './verify-email-form';

// The Server Actions: here, only what they give back to the page.
vi.mock('./actions', () => ({
  verifyEmail: vi.fn(),
  resendEmailVerification: vi.fn(),
}));

const button = (name: string) => screen.queryByRole('button', { name });

/** What the page shows once the action answered `state` to the click. */
async function confirmWith(state: VerifyEmailState) {
  vi.mocked(verifyEmail).mockResolvedValue(state);
  render(<VerifyEmailForm token="a-token" />);
  await act(async () => fireEvent.click(button('Confirmar email')!));
}

describe('VerifyEmailForm', () => {
  it.each([
    ['the login, without a session', false, 'Entrar', '/login'],
    [
      'the account, with a session of another account',
      true,
      'Ir para a sua conta',
      '/account',
    ],
  ])(
    'tells the email is confirmed, and links to %s',
    async (_, signedIn, name, href) => {
      await confirmWith({ status: 'verified', signedIn });

      expect(screen.getByRole('status').textContent).toBe(
        `Email confirmado${name}`,
      );
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(
        href,
      );
    },
  );

  it('sends a link of no use to the login, without a session', async () => {
    await confirmWith({ status: 'invalid', account: 'none' });

    expect(screen.getByRole('alert').textContent).toContain(
      'Este link não vale mais',
    );
    expect(
      screen
        .getByRole('link', { name: 'Entre para pedir outro link' })
        .getAttribute('href'),
    ).toBe('/login');
    expect(button('Reenviar')).toBeNull();
  });

  it('tells, for a link of no use, the email of the account is confirmed, with nothing to send', async () => {
    await confirmWith({ status: 'invalid', account: 'verified' });

    const alert = screen.getByRole('alert').textContent;
    expect(alert).toContain('Este link não vale mais');
    expect(alert).toContain('O email da sua conta já está confirmado.');
    expect(button('Reenviar')).toBeNull();
  });

  it('tells it could not confirm, and the button tries the same link again', async () => {
    await confirmWith({ status: 'failed', message: 'Algo deu errado.' });
    expect(screen.getByRole('alert').textContent).toBe(
      'Não foi possível confirmar o emailAlgo deu errado.',
    );
    vi.mocked(verifyEmail).mockClear();

    await act(async () => fireEvent.click(button('Confirmar email')!));

    const [, form] = vi.mocked(verifyEmail).mock.calls[0];
    expect(form.get('token')).toBe('a-token');
  });
});
