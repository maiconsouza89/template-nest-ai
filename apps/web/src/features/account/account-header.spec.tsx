import { render, screen } from '@testing-library/react';
import type { CurrentUser } from '@/lib/session/current-user';
import { AccountHeader } from './account-header';

const ANA: CurrentUser = {
  id: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
  name: 'Ana Souza',
  emailVerified: true,
  role: 'user',
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  photoUrl: null,
};

const renderHeader = (user: CurrentUser) =>
  render(<AccountHeader user={user} />);

const avatarOf = (container: HTMLElement) =>
  container.querySelector('[data-slot="avatar"]');

describe('AccountHeader', () => {
  it('shows the name, the email and the avatar, and no role of a user', () => {
    renderHeader(ANA);

    expect(screen.getByRole('heading', { name: 'Sua conta' })).toBeDefined();
    expect(screen.getByText('Ana Souza')).toBeDefined();
    expect(screen.getByText('ana@example.com')).toBeDefined();
    expect(screen.getByText('AS')).toBeDefined();
    expect(screen.queryByText('Administrador do sistema')).toBeNull();
    expect(screen.queryByText('Usuário')).toBeNull();
    expect(screen.queryByText('Email não verificado')).toBeNull();
  });

  it('shows the avatar of 64px, with no button, without an image', () => {
    const { container } = renderHeader(ANA);

    expect(avatarOf(container)?.getAttribute('data-size')).toBe('xl');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows `image` in place of the avatar', () => {
    const { container } = render(
      <AccountHeader
        user={ANA}
        image={<div data-slot="image-upload">A foto</div>}
      />,
    );

    expect(screen.getByText('A foto')).toBeDefined();
    expect(avatarOf(container)).toBeNull();
  });

  it('shows "Sem nome" for an account without a name, in gray, never the email', () => {
    renderHeader({ ...ANA, email: 'ana.souza@example.com', name: null });

    expect(screen.getByText('Sem nome').className).toContain(
      'text-muted-foreground',
    );
    expect(screen.getByText('AN')).toBeDefined();
  });

  it('CA-28 (005-conta-redesign): marks an admin of the system', () => {
    renderHeader({ ...ANA, role: 'admin' });

    expect(screen.getByText('Administrador do sistema')).toBeDefined();
  });

  it('marks an email that is still to be verified', () => {
    renderHeader({ ...ANA, emailVerified: false });

    expect(screen.getByText('Email não verificado')).toBeDefined();
  });
});
