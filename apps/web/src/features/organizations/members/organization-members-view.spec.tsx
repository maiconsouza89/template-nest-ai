import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Member, Organization } from '../organization';
import { loadMoreMembersAction } from './actions';
import { MEMBERS_UNAVAILABLE } from './member-list-query';
import { OrganizationMembersView } from './organization-members-view';

vi.mock('./actions', () => ({
  loadMoreMembersAction: vi.fn(),
  changeRoleAction: vi.fn(),
  removeMemberAction: vi.fn(),
}));

const ACME: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'owner',
  memberCount: 2,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  logoUrl: null,
};

const member = (
  email: string,
  role: Member['role'],
  index: number,
): Member => ({
  userId: `0198c0de-0000-7000-8000-${String(index).padStart(12, '0')}`,
  email,
  name: null,
  role,
  joinedAt: '2026-12-01T12:00:00.000Z',
  photoUrl: null,
});

const ANA = member('ana@example.com', 'owner', 1);
const BIA = member('bia@example.com', 'member', 2);

const renderView = (
  props: Partial<React.ComponentProps<typeof OrganizationMembersView>> = {},
) =>
  render(
    <OrganizationMembersView
      organization={ACME}
      page={{ items: [ANA, BIA], nextCursor: null }}
      viewerId={ANA.userId}
      {...props}
    />,
  );

describe('OrganizationMembersView', () => {
  it('puts the search, from the one of the URL, above the members', () => {
    renderView({
      q: 'bia',
      page: { items: [BIA], nextCursor: null },
    });

    const search = screen.getByRole('search');
    expect(
      within(search).getByRole<HTMLInputElement>('searchbox', {
        name: 'Buscar membros',
      }).value,
    ).toBe('bia');
    expect(search.getAttribute('action')).toBe(
      `/organizations/${ACME.id}/members`,
    );
    expect(
      within(search).getByRole('button', { name: 'Buscar' }),
    ).toBeDefined();
    // "Convidar" is in the bar of the page.
    expect(screen.queryByRole('button', { name: 'Convidar' })).toBeNull();
    expect(
      search.compareDocumentPosition(screen.getByRole('table')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('lists the members in a table and in the list of the phone', () => {
    renderView();

    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Carregar mais' })).toBeNull();
  });

  it('has "Carregar mais" while there are more members', () => {
    renderView({ page: { items: [ANA, BIA], nextCursor: 'next' } });

    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeDefined();
  });

  it('keeps the members in sight, with the alert, when the next page could not be read', async () => {
    vi.mocked(loadMoreMembersAction).mockResolvedValueOnce({ ok: false });
    renderView({ page: { items: [ANA, BIA], nextCursor: 'next' } });

    await act(async () =>
      fireEvent.click(screen.getByRole('button', { name: 'Carregar mais' })),
    );

    expect(screen.getByRole('alert').textContent).toBe(MEMBERS_UNAVAILABLE);
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Carregar mais' })).toBeDefined();
  });

  it('tells a search with no member, with the link that clears it', () => {
    renderView({ q: 'zz', page: { items: [], nextCursor: null } });

    expect(screen.getByText('Nenhum membro encontrado')).toBeDefined();
    expect(
      screen.getByText('Nenhum email da organização tem “zz”.'),
    ).toBeDefined();
    expect(
      screen.getByRole('link', { name: 'Limpar busca' }).getAttribute('href'),
    ).toBe(`/organizations/${ACME.id}/members`);
    expect(screen.queryByRole('table')).toBeNull();
  });
});
