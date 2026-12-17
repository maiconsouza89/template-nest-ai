import { render, screen } from '@testing-library/react';
import { LinkTabs } from './link-tabs';

describe('LinkTabs', () => {
  it('links each tab to its page, in a navigation, the current one marked', () => {
    render(
      <LinkTabs
        label="Seções"
        tabs={[
          { href: '/account', label: 'Perfil', current: true },
          { href: '/account/security', label: 'Segurança', current: false },
        ]}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Seções' });
    expect(nav).toBeDefined();
    const profile = screen.getByRole('link', { name: 'Perfil' });
    const security = screen.getByRole('link', { name: 'Segurança' });
    expect(profile.getAttribute('href')).toBe('/account');
    expect(profile.getAttribute('aria-current')).toBe('page');
    expect(security.getAttribute('href')).toBe('/account/security');
    expect(security.hasAttribute('aria-current')).toBe(false);
  });
});
