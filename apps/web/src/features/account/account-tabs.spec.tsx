import { render, screen } from '@testing-library/react';
import { AccountTabs } from './account-tabs';

describe('AccountTabs', () => {
  it.each([
    ['profile', 'Perfil'],
    ['security', 'Segurança'],
    ['danger', 'Zona de perigo'],
  ] as const)(
    'links the three tabs to their pages, only %s marked',
    (current, name) => {
      render(<AccountTabs current={current} />);

      const links = screen.getAllByRole('link');
      expect(
        links.map((link) => [link.textContent, link.getAttribute('href')]),
      ).toEqual([
        ['Perfil', '/account'],
        ['Segurança', '/account/security'],
        ['Zona de perigo', '/account/danger'],
      ]);
      expect(
        links
          .filter((link) => link.hasAttribute('aria-current'))
          .map((link) => link.textContent),
      ).toEqual([name]);
    },
  );
});
