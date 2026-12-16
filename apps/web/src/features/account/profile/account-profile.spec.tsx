import { render, screen } from '@testing-library/react';
import { AccountProfile } from './account-profile';

describe('AccountProfile', () => {
  it('shows the form, and the day the account was created, in Brazil', () => {
    render(
      <AccountProfile
        createdAt="2026-12-01T12:00:00.000Z"
        nameForm={<form aria-label="Perfil" />}
      />,
    );

    expect(screen.getByRole('form', { name: 'Perfil' })).toBeDefined();
    expect(screen.getByText('Conta criada em 01/12/2026')).toBeDefined();
  });

  it('counts the day in Brazil, not in UTC', () => {
    render(
      <AccountProfile createdAt="2026-12-02T02:00:00.000Z" nameForm={null} />,
    );

    expect(screen.getByText('Conta criada em 01/12/2026')).toBeDefined();
  });
});
