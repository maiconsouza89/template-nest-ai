import { render, screen } from '@testing-library/react';
import type { Organization } from '../organization';
import { OrganizationCards } from './organization-cards';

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

describe('OrganizationCards', () => {
  beforeEach(() => {
    render(
      <OrganizationCards
        organizations={[
          organization('a', 'Acme', 'owner', 3),
          organization('b', LONG, 'admin', 1),
        ]}
        activeId="a"
      />,
    );
  });

  it('shows each organization in an item: the name and "Ativa", then the role and the members, singular or plural', () => {
    expect(
      screen.getAllByRole('listitem').map((item) => item.textContent),
    ).toEqual([
      'ACAcmeAtivaProprietário3 membros',
      `IN${LONG}Administrador1 membro`,
    ]);
  });

  it('links each name to its organization, with the whole name as the title', () => {
    const link = screen.getByRole('link', { name: LONG });

    expect(link.getAttribute('href')).toBe('/organizations/b');
    expect(link.getAttribute('title')).toBe(LONG);
  });

  it('makes the whole item the link of its organization, with one link in it', () => {
    for (const item of screen.getAllByRole('listitem')) {
      const links = item.querySelectorAll('a');
      expect(links).toHaveLength(1);
      // Its `::after` covers the item, the box with `relative`.
      expect(item.className).toContain('relative');
      expect(links[0].className).toContain('after:inset-0');
    }
  });
});
