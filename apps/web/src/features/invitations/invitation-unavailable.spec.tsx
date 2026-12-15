import { render, screen } from '@testing-library/react';
import { InvitationUnavailable } from './invitation-unavailable';

describe('InvitationUnavailable', () => {
  it('tells an invitation no longer valid, with no retry', () => {
    render(
      <InvitationUnavailable
        result={{ status: 'invalid' }}
        href="/accept-invitation?token=abc"
      />,
    );

    expect(screen.getByRole('alert').textContent).toContain(
      'Este convite não vale mais',
    );
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('tells the API asks to wait, with no retry', () => {
    render(
      <InvitationUnavailable
        result={{ status: 'limited', message: 'Aguarde um minuto.' }}
        href="/accept-invitation?token=abc"
      />,
    );

    expect(screen.getByRole('alert').textContent).toContain(
      'Aguarde um minuto.',
    );
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('CA-33: tells the invitation could not be loaded, and retries the page', () => {
    render(
      <InvitationUnavailable
        result={{ status: 'unavailable' }}
        href="/register?invitation=abc"
      />,
    );

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toContain(
      'Não foi possível carregar o convite agora.',
    );
    expect(alert.textContent).toContain('Tente de novo em instantes.');
    expect(
      screen.getByRole('link', { name: 'Tentar de novo' }).getAttribute('href'),
    ).toBe('/register?invitation=abc');
  });
});
