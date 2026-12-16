import { render, screen } from '@testing-library/react';
import type { CurrentUser } from '@/lib/session/current-user';
import { AccountDetailsView } from './account-details-view';

const ANA: CurrentUser = {
  id: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
  name: null,
  emailVerified: true,
  role: 'admin',
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

describe('AccountDetailsView', () => {
  it('shows the email, the role and the date the account was created', () => {
    render(<AccountDetailsView user={ANA} />);

    expect(screen.getByText('ana@example.com')).toBeDefined();
    expect(screen.getByText('Administrador')).toBeDefined();
    expect(screen.getByText('1 de dezembro de 2026')).toBeDefined();
    expect(screen.queryByText('Email não verificado')).toBeNull();
  });

  it('marks an email that is still to be verified', () => {
    render(<AccountDetailsView user={{ ...ANA, emailVerified: false }} />);

    expect(screen.getByText('Email não verificado')).toBeDefined();
  });
});
