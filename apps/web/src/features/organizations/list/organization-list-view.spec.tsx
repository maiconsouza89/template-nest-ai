import { render, screen } from '@testing-library/react';
import type { Organization } from '../organization';
import { OrganizationListView } from './organization-list-view';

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

const nextPage = () => screen.queryByRole('link', { name: 'Próxima página' });
const createLink = () =>
  screen.queryByRole('link', { name: 'Criar organização' });

describe('OrganizationListView', () => {
  it('lists each organization, a link to it, with the role', () => {
    render(
      <OrganizationListView
        page={{ items: [ACME, GLOBEX], nextCursor: null }}
        isFirstPage
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Acmeproprietário',
      'Globexmembro',
    ]);
    expect(
      screen.getByRole('link', { name: 'Acme' }).getAttribute('href'),
    ).toBe(`/organizations/${ACME.id}`);
    expect(
      screen.getByRole('link', { name: 'Globex' }).getAttribute('href'),
    ).toBe(`/organizations/${GLOBEX.id}`);
    expect(nextPage()).toBeNull();
    expect(createLink()?.getAttribute('href')).toBe('/organizations/new');
  });

  it('links to the next page when there is one', () => {
    render(
      <OrganizationListView
        page={{ items: [ACME, GLOBEX], nextCursor: GLOBEX.id }}
        isFirstPage
      />,
    );

    expect(nextPage()?.getAttribute('href')).toBe(
      `/organizations?cursor=${GLOBEX.id}`,
    );
  });

  it('tells when the account is a member of no organization', () => {
    render(
      <OrganizationListView
        page={{ items: [], nextCursor: null }}
        isFirstPage
      />,
    );

    expect(
      screen.getByText('Você não é membro de nenhuma organização.'),
    ).toBeDefined();
    expect(screen.queryByRole('list')).toBeNull();
    expect(createLink()?.getAttribute('href')).toBe('/organizations/new');
  });

  it('tells when a later page has no organization left', () => {
    render(
      <OrganizationListView
        page={{ items: [], nextCursor: null }}
        isFirstPage={false}
      />,
    );

    expect(screen.getByText('Não há mais organizações.')).toBeDefined();
    expect(
      screen.getByRole('link', { name: 'Voltar à primeira página' }),
    ).toBeDefined();
    expect(
      screen.queryByText('Você não é membro de nenhuma organização.'),
    ).toBeNull();
  });
});
