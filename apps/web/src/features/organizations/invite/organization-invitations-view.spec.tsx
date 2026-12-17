import { render, screen, within } from '@testing-library/react';
import type { Invitation, Organization } from '../organization';
import { OrganizationInvitationsView } from './organization-invitations-view';

vi.mock('./actions', () => ({
  inviteAction: vi.fn(),
  resendInvitationAction: vi.fn(),
  cancelInvitationAction: vi.fn(),
  loadMoreInvitationsAction: vi.fn(),
}));

const ACME: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'owner',
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  logoUrl: null,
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
    name: null,
    photoUrl: null,
  },
  expiresAt: '2026-12-22T12:00:00.000Z',
});

const INVITATIONS = [
  invitation('eva@example.com', 'member', 1),
  invitation('felipe@example.com', 'admin', 2),
];

const renderView = (items: Invitation[], nextCursor: string | null = null) =>
  render(
    <OrganizationInvitationsView
      organization={ACME}
      page={{ items, nextCursor }}
    />,
  );

describe('OrganizationInvitationsView', () => {
  it('puts the button "Convidar" above the invitations', () => {
    const { container } = renderView(INVITATIONS);

    const invite = screen.getByRole('button', { name: 'Convidar' });
    const [table] = screen.getAllByRole('table');
    expect(
      invite.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Convidar' })).toHaveLength(1);
    expect(container.textContent).not.toContain('Convites pendentes');
  });

  it('lists the invitations, each with its menu, in a table and in the list of the phone', () => {
    renderView(INVITATIONS);

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(rows[1].textContent).toContain('eva@example.com');
    expect(
      screen.getAllByRole('button', {
        name: 'Ações do convite para eva@example.com',
      }),
    ).toHaveLength(2);
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual([
      expect.stringContaining('eva@example.com'),
      expect.stringContaining('felipe@example.com'),
    ]);
  });

  it('offers more while there are more', () => {
    renderView(INVITATIONS, INVITATIONS[1].id);

    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeDefined();
  });

  it('has no "Carregar mais" on the last page', () => {
    renderView(INVITATIONS);

    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
  });

  it('CA-24: tells there is no invitation, with the button "Convidar"', () => {
    renderView([]);

    expect(screen.getByText('Nenhum convite pendente')).toBeDefined();
    expect(
      screen.getByText(
        'Os convites aparecem aqui até serem aceitos ou vencerem.',
      ),
    ).toBeDefined();
    expect(screen.getAllByRole('button', { name: 'Convidar' })).toHaveLength(1);
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('tells the invitations could not be read, keeping the button "Convidar"', () => {
    render(<OrganizationInvitationsView organization={ACME} page={null} />);

    expect(
      screen.getByText('Não foi possível carregar os convites.'),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Convidar' })).toBeDefined();
    expect(screen.queryByText('Nenhum convite pendente')).toBeNull();
  });
});
