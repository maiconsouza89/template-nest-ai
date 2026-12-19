import { render, screen } from '@testing-library/react';
import type { Organization } from '../organization';
import { OrganizationListView } from './organization-list-view';

// The action of "Carregar mais" runs on the server: here, never called.
vi.mock('./actions', () => ({ loadMoreOrganizationsAction: vi.fn() }));
// The toast of a success: here, its text and the query that leaves the URL.
vi.mock('@/components/feedback/notice-toast', () => ({
  NoticeToast: ({ message, params }: { message: string; params: string[] }) => (
    <output data-params={params.join()}>{message}</output>
  ),
}));

const organization = (
  id: string,
  name: string,
  role: Organization['role'],
): Organization => ({
  id,
  name,
  role,
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  logoUrl: null,
});

const ACME = organization(
  '0198c0de-0000-7000-8000-000000000010',
  'Acme',
  'owner',
);
const GLOBEX = organization(
  '0198c0de-0000-7000-8000-0000000000a1',
  'Globex',
  'member',
);

const createLinks = () =>
  screen.queryAllByRole('link', { name: 'Criar organização' });
const loadMore = () => screen.queryByRole('button', { name: 'Carregar mais' });

describe('OrganizationListView', () => {
  it('lists the organizations under the title, with the link to create one beside it', () => {
    render(
      <OrganizationListView
        page={{ items: [ACME, GLOBEX], nextCursor: null }}
        activeId={ACME.id}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Organizações' }),
    ).toBeDefined();
    expect(createLinks().map((link) => link.getAttribute('href'))).toEqual([
      '/organizations/new',
    ]);
    expect(
      screen.getAllByRole('link', { name: 'Acme' })[0].getAttribute('href'),
    ).toBe(`/organizations/${ACME.id}`);
    expect(screen.getAllByRole('link', { name: 'Globex' })).toHaveLength(2);
    expect(loadMore()).toBeNull();
    expect(
      screen.queryByText('Você não participa de nenhuma organização'),
    ).toBeNull();
  });

  it('offers "Carregar mais" while there are more', () => {
    render(
      <OrganizationListView
        page={{ items: [ACME, GLOBEX], nextCursor: GLOBEX.id }}
      />,
    );

    expect(loadMore()).not.toBeNull();
  });

  it('invites to create an organization when the account has none, without the link of the title', () => {
    render(<OrganizationListView page={{ items: [], nextCursor: null }} />);

    expect(
      screen.getByText('Você não participa de nenhuma organização'),
    ).toBeDefined();
    expect(
      screen.getByText(
        'Crie uma organização para dividir as tarefas com outras pessoas.',
      ),
    ).toBeDefined();
    expect(screen.queryByRole('table')).toBeNull();
    expect(createLinks().map((link) => link.getAttribute('href'))).toEqual([
      '/organizations/new',
    ]);
  });

  it('shows the notice, when given, as a toast, taking the notice and the name out of the URL', () => {
    render(
      <OrganizationListView
        page={{ items: [ACME], nextCursor: null }}
        notice="Globex foi excluída"
      />,
    );

    const notice = screen.getByRole('status');
    expect(notice.textContent).toBe('Globex foi excluída');
    expect(notice.dataset.params).toBe('notice,name');
  });
});
