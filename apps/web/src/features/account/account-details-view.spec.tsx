import { render, screen } from '@testing-library/react';
import { AccountDetailsView } from './account-details-view';

describe('AccountDetailsView', () => {
  it('shows the email, the role and the date the account was created', () => {
    render(
      <AccountDetailsView
        user={{
          id: '0198c0de-0000-7000-8000-000000000001',
          email: 'ana@example.com',
          emailVerified: true,
          role: 'admin',
          createdAt: '2026-12-01T12:00:00.000Z',
          updatedAt: '2026-12-01T12:00:00.000Z',
        }}
      />,
    );

    expect(screen.getByText('ana@example.com')).toBeDefined();
    expect(screen.getByText('Administrador')).toBeDefined();
    expect(screen.getByText('1 de dezembro de 2026')).toBeDefined();
  });
});
