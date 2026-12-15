import { render, screen } from '@testing-library/react';
import type { Member, Organization } from '../organization';
import { OrganizationMembersView } from './organization-members-view';

const ACME: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'owner',
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

const member = (
  email: string,
  role: Member['role'],
  index: number,
): Member => ({
  userId: `0198c0de-0000-7000-8000-${String(index).padStart(12, '0')}`,
  email,
  role,
  joinedAt: '2026-12-01T12:00:00.000Z',
});

const MEMBERS = [
  member('ana@example.com', 'owner', 1),
  member('bia@example.com', 'member', 2),
];

describe('OrganizationMembersView', () => {
  it('lists the members in the section of them, with their roles', () => {
    render(
      <OrganizationMembersView
        organization={ACME}
        page={{ items: MEMBERS, nextCursor: null }}
      />,
    );

    const section = screen.getByRole('region', { name: 'Membros' });
    const rows = screen.getAllByRole('listitem');
    expect(section.contains(rows[0])).toBe(true);
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('ana@example.com');
    expect(rows[0].textContent).toContain('proprietário');
    expect(rows[1].textContent).toContain('bia@example.com');
    expect(rows[1].textContent).toContain('membro');
  });

  it('links to the next page of the members, with the cursor', () => {
    render(
      <OrganizationMembersView
        organization={ACME}
        page={{ items: MEMBERS, nextCursor: MEMBERS[1].userId }}
      />,
    );

    expect(
      screen.getByRole('link', { name: 'Mais membros' }).getAttribute('href'),
    ).toBe(
      `/organizations/${ACME.id}/members?membersCursor=${MEMBERS[1].userId}`,
    );
  });

  it('has no link on the last page', () => {
    render(
      <OrganizationMembersView
        organization={ACME}
        page={{ items: MEMBERS, nextCursor: null }}
      />,
    );

    expect(screen.queryByRole('link', { name: 'Mais membros' })).toBeNull();
  });

  it('puts in each row the actions it is given for the member', () => {
    render(
      <OrganizationMembersView
        organization={ACME}
        page={{ items: MEMBERS, nextCursor: null }}
        memberActions={(each) => (
          <button type="button">Remover {each.email}</button>
        )}
      />,
    );

    const rows = screen.getAllByRole('listitem');
    expect(rows[0].querySelector('button')?.textContent).toBe(
      'Remover ana@example.com',
    );
    expect(rows[1].querySelector('button')?.textContent).toBe(
      'Remover bia@example.com',
    );
  });

  it('has no actions without them', () => {
    render(
      <OrganizationMembersView
        organization={ACME}
        page={{ items: MEMBERS, nextCursor: null }}
      />,
    );

    expect(screen.queryByRole('button')).toBeNull();
  });
});
