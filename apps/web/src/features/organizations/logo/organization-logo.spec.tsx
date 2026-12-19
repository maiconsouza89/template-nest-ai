import { render, screen } from '@testing-library/react';
import type { Organization } from '../organization';
import { OrganizationLogo } from './organization-logo';

vi.mock('./actions', () => ({
  uploadLogoAction: vi.fn(async () => ({})),
  removeLogoAction: vi.fn(async () => ({})),
}));

const ACME: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'owner',
  memberCount: 2,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  logoUrl: 'http://bucket/acme.webp',
};
const NOTE = 'JPEG, PNG ou WebP, até 10 MB.';

const button = (name: string) => screen.queryByRole('button', { name });

describe('OrganizationLogo', () => {
  it.each(['owner', 'admin'] as const)(
    'gives an %s "Alterar logo", described by the note',
    (role) => {
      render(<OrganizationLogo organization={{ ...ACME, role }} />);

      expect(button('Alterar logo')).not.toBeNull();
      expect(button('Alterar logo')?.getAttribute('aria-describedby')).toBe(
        screen.getByText(NOTE).id,
      );
    },
  );

  it('gives "Enviar logo" without a logo', () => {
    render(<OrganizationLogo organization={{ ...ACME, logoUrl: null }} />);

    expect(button('Enviar logo')).not.toBeNull();
    expect(button('Alterar logo')).toBeNull();
  });

  it('CA-42: shows a member the logo, without a button nor the note', () => {
    const { container } = render(
      <OrganizationLogo organization={{ ...ACME, role: 'member' }} />,
    );

    expect(container.querySelector('[data-slot="avatar"]')).not.toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByText(NOTE)).toBeNull();
  });
});
