import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Organization } from '../organization';
import { loadMoreOrganizationsAction } from './actions';
import { OrganizationListItems } from './organization-list-items';
import { LIST_UNAVAILABLE } from './organization-pages';

vi.mock('./actions', () => ({ loadMoreOrganizationsAction: vi.fn() }));

const organization = (id: string, name: string): Organization => ({
  id,
  name,
  role: 'member',
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  logoUrl: null,
});

const ACME = organization('a', 'Acme');
const BETA = organization('b', 'Beta');

const rows = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => row.textContent);
const loadMore = () => screen.queryByRole('button', { name: 'Carregar mais' });
const clickLoadMore = () => act(async () => fireEvent.click(loadMore()!));

describe('OrganizationListItems', () => {
  beforeEach(() => {
    vi.mocked(loadMoreOrganizationsAction).mockReset();
    render(
      <OrganizationListItems page={{ items: [ACME], nextCursor: ACME.id }} />,
    );
  });

  it('adds the next page below, and drops the button on the last one', async () => {
    vi.mocked(loadMoreOrganizationsAction).mockResolvedValue({
      ok: true,
      items: [BETA],
      nextCursor: null,
    });

    await clickLoadMore();

    expect(loadMoreOrganizationsAction).toHaveBeenCalledWith(ACME.id);
    expect(rows()).toEqual(['ACAcmeMembro1', 'BEBetaMembro1']);
    expect(loadMore()).toBeNull();
  });

  it.each([
    ['could not be read', () => Promise.resolve({ ok: false as const })],
    ['was not reached', () => Promise.reject(new Error('offline'))],
  ])(
    'keeps the organizations in sight, with the alert, when the page %s; a later success drops the alert',
    async (_, failure) => {
      vi.mocked(loadMoreOrganizationsAction).mockImplementationOnce(failure);

      await clickLoadMore();

      expect(screen.getByText(LIST_UNAVAILABLE)).toBeDefined();
      expect(rows()).toEqual(['ACAcmeMembro1']);
      expect(loadMore()).not.toBeNull();

      vi.mocked(loadMoreOrganizationsAction).mockResolvedValue({
        ok: true,
        items: [BETA],
        nextCursor: null,
      });
      await clickLoadMore();

      expect(screen.queryByText(LIST_UNAVAILABLE)).toBeNull();
      expect(rows()).toEqual(['ACAcmeMembro1', 'BEBetaMembro1']);
    },
  );
});
