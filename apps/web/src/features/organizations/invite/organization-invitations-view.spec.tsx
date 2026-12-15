import { render, screen } from '@testing-library/react';
import type { Invitation, Organization } from '../organization';
import { OrganizationInvitationsView } from './organization-invitations-view';

const ACME: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'owner',
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

const invitation = (
  email: string,
  role: Invitation['role'],
  index: number,
): Invitation => ({
  id: `0198c0de-0000-7000-9000-${String(index).padStart(12, '0')}`,
  email,
  role,
  invitedBy: {
    id: '0198c0de-0000-7000-8000-000000000001',
    email: 'ana@example.com',
  },
  expiresAt: '2026-12-15T12:00:00.000Z',
});

const INVITATIONS = [
  invitation('carla@example.com', 'member', 1),
  invitation('caio@example.com', 'admin', 2),
];

const renderView = (
  page: React.ComponentProps<typeof OrganizationInvitationsView>['page'],
  invitationActions?: (invitation: Invitation) => React.ReactNode,
) =>
  render(
    <OrganizationInvitationsView
      organization={ACME}
      page={page}
      invitationActions={invitationActions}
    >
      <form aria-label="Convidar" />
    </OrganizationInvitationsView>,
  );

describe('OrganizationInvitationsView', () => {
  it('lists the invitations in the section, with the role and the day they expire', () => {
    renderView({ items: INVITATIONS, nextCursor: null });

    const section = screen.getByRole('region', { name: 'Convites pendentes' });
    const rows = screen.getAllByRole('listitem');
    expect(section.contains(rows[0])).toBe(true);
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('carla@example.com');
    expect(rows[0].textContent).toContain('membro');
    expect(rows[0].textContent).toContain('vence em 15/12/2026');
    expect(rows[1].textContent).toContain('administrador');
  });

  it('shows the form it is given in the section', () => {
    renderView({ items: [], nextCursor: null });

    const section = screen.getByRole('region', { name: 'Convites pendentes' });
    expect(section.contains(screen.getByRole('form'))).toBe(true);
  });

  it('tells when there is no invitation', () => {
    renderView({ items: [], nextCursor: null });

    expect(screen.getByText('Nenhum convite pendente.')).toBeDefined();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('tells when the invitations could not be read', () => {
    renderView(null);

    expect(
      screen.getByText('Não foi possível carregar os convites.'),
    ).toBeDefined();
  });

  it('links to the next page of the invitations, with the cursor', () => {
    renderView({ items: INVITATIONS, nextCursor: INVITATIONS[1].id });

    expect(
      screen.getByRole('link', { name: 'Mais convites' }).getAttribute('href'),
    ).toBe(
      `/organizations/${ACME.id}/invitations?invitationsCursor=${INVITATIONS[1].id}`,
    );
  });

  it('has no link on the last page', () => {
    renderView({ items: INVITATIONS, nextCursor: null });

    expect(screen.queryByRole('link', { name: 'Mais convites' })).toBeNull();
  });

  it('shows the actions of each invitation', () => {
    renderView({ items: INVITATIONS, nextCursor: null }, (each) => (
      <button type="button">Cancelar {each.email}</button>
    ));

    expect(
      screen.getByRole('button', { name: 'Cancelar carla@example.com' }),
    ).toBeDefined();
  });
});
