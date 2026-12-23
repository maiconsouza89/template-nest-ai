import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Invitation, Organization } from '../organization';
import { loadMoreInvitationsAction } from './actions';
import { INVITATIONS_UNAVAILABLE } from './invitation-list';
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

const renderView = (
  items: Invitation[],
  nextCursor: string | null = null,
  role: Organization['role'] = 'owner',
) =>
  render(
    <OrganizationInvitationsView
      organization={{ ...ACME, role }}
      page={{ items, nextCursor }}
    />,
  );

describe('OrganizationInvitationsView', () => {
  it('leaves "Convidar" to the bar of the page, above the invitations', () => {
    const { container } = renderView(INVITATIONS);

    expect(screen.queryByRole('button', { name: 'Convidar' })).toBeNull();
    expect(screen.getAllByRole('table')).toHaveLength(1);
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

  it('offers, in the menu of an invitation, what the role of the account allows: an admin only cancels one as admin', async () => {
    renderView([invitation('eva@example.com', 'admin', 1)], null, 'admin');

    // The one of the table: the list of the phone has its own.
    fireEvent.click(
      within(screen.getByRole('table')).getByRole('button', {
        name: 'Ações do convite para eva@example.com',
      }),
    );

    expect(
      (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
    ).toEqual(['Cancelar convite']);
  });

  it('offers more while there are more', () => {
    renderView(INVITATIONS, INVITATIONS[1].id);

    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeDefined();
  });

  it('has no "Carregar mais" on the last page', () => {
    renderView(INVITATIONS);

    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
  });

  it('keeps the invitations in sight, with the alert, when the next page could not be read', async () => {
    vi.mocked(loadMoreInvitationsAction).mockResolvedValueOnce({ ok: false });
    renderView(INVITATIONS, INVITATIONS[1].id);

    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Carregar mais' })),
    );

    expect(screen.getByRole('alert').textContent).toBe(INVITATIONS_UNAVAILABLE);
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(
      3,
    );
    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeDefined();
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

  it('tells the invitations could not be read, with "Convidar" in the bar of the page', () => {
    render(<OrganizationInvitationsView organization={ACME} page={null} />);

    expect(
      screen.getByText('Não foi possível carregar os convites.'),
    ).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Convidar' })).toBeNull();
    expect(screen.queryByText('Nenhum convite pendente')).toBeNull();
  });
});
