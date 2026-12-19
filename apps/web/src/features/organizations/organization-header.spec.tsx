import { render, screen } from '@testing-library/react';
import type { Organization } from './organization';
import { OrganizationHeader } from './organization-header';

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

describe('OrganizationHeader', () => {
  it('shows the name as the title of the page', () => {
    render(<OrganizationHeader organization={ACME} />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Acme');
  });

  it('shows the avatar of 64px, with no button, without an image', () => {
    const { container } = render(<OrganizationHeader organization={ACME} />);

    expect(
      container
        .querySelector('[data-slot="avatar"]')
        ?.getAttribute('data-size'),
    ).toBe('xl');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows `image` in place of the avatar', () => {
    const { container } = render(
      <OrganizationHeader
        organization={ACME}
        image={<div data-slot="image-upload">O logo</div>}
      />,
    );

    expect(screen.getByText('O logo')).toBeDefined();
    expect(container.querySelector('[data-slot="avatar"]')).toBeNull();
  });

  it.each([
    ['owner', 'Proprietário'],
    ['admin', 'Administrador'],
    ['member', 'Membro'],
  ] as const)('shows the role %s in a badge, %s', (role, label) => {
    render(<OrganizationHeader organization={{ ...ACME, role }} />);

    expect(screen.getByText(label, { exact: true })).toBeDefined();
  });
});
