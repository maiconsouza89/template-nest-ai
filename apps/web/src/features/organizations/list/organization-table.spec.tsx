import { render, screen, within } from '@testing-library/react';
import type { Organization } from '../organization';
import { OrganizationTable } from './organization-table';

const organization = (
  id: string,
  name: string,
  role: Organization['role'],
  memberCount: number,
): Organization => ({
  id,
  name,
  role,
  memberCount,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  logoUrl: null,
});

const LONG =
  'Instituto de Pesquisa e Desenvolvimento Tecnológico do Brasil Central';
const ACME = organization('a', 'Acme', 'owner', 3);
const BETA = organization('b', 'Beta', 'member', 2);
const LONG_ONE = organization('c', LONG, 'admin', 1);

const rowOf = (name: string) =>
  screen
    .getAllByRole('row')
    .find((row) => within(row).queryByRole('link', { name }))!;

describe('OrganizationTable', () => {
  beforeEach(() => {
    render(
      <OrganizationTable
        organizations={[ACME, BETA, LONG_ONE]}
        activeId={ACME.id}
      />,
    );
  });

  it('has the columns of the organization, the role and the members', () => {
    expect(
      screen.getAllByRole('columnheader').map((cell) => cell.textContent),
    ).toEqual(['Organização', 'Seu papel', 'Membros']);
  });

  it('shows the role and how many members, with "Ativa" only on the active one', () => {
    const cells = (name: string) =>
      within(rowOf(name))
        .getAllByRole('cell')
        .map((cell) => cell.textContent);

    expect(cells('Acme')).toEqual(['ACAcmeAtiva', 'Proprietário', '3']);
    expect(cells('Beta')).toEqual(['BEBeta', 'Membro', '2']);
    expect(cells(LONG)).toEqual([`IN${LONG}`, 'Administrador', '1']);
  });

  it('links each name to its organization, with the whole name as the title', () => {
    const link = within(rowOf(LONG)).getByRole('link');

    expect(link.getAttribute('href')).toBe('/organizations/c');
    expect(link.getAttribute('title')).toBe(LONG);
    expect(link.className).toContain('truncate');
  });
});
