import { act, render, screen, waitFor } from '@testing-library/react';
import type { Route } from 'next';
import { usePathname } from 'next/navigation';
import { SidebarProvider } from '@/components/ui/sidebar';
import { MainNavLinks } from './main-nav-links';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

// The sidebar asks whether the window is the size of a phone: jsdom has no
// media queries.
beforeAll(() => {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList;
});

const ACME = '/organizations/0198c0de-0000-7000-8000-000000000010' as Route;

function renderAt(
  pathname: string,
  organizationHref: Route = ACME,
  { open = true } = {},
) {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(
    <SidebarProvider defaultOpen={open}>
      <MainNavLinks organizationHref={organizationHref} />
    </SidebarProvider>,
  );
  return screen.getByRole('navigation', { name: 'Navegação principal' });
}

const links = () => screen.getAllByRole('link');
const current = () =>
  links()
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent);

describe('MainNavLinks', () => {
  it('links to the home, the tasks and the organization, in this order', () => {
    renderAt('/');

    expect(links().map((link) => link.textContent)).toEqual([
      'Início',
      'Tarefas',
      'Organização',
    ]);
    expect(links().map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/tasks',
      ACME,
    ]);
  });

  it('links the organization to the href it receives', () => {
    renderAt('/', '/organizations');

    expect(screen.getByRole('link', { name: 'Organização' })).toHaveProperty(
      'pathname',
      '/organizations',
    );
  });

  it.each([
    ['/', 'Início'],
    ['/tasks', 'Tarefas'],
    ['/tasks/new', 'Tarefas'],
    ['/organizations', 'Organização'],
    [ACME, 'Organização'],
  ])('in %s, marks only %s as the current one', (pathname, name) => {
    renderAt(pathname);

    expect(current()).toEqual([name]);
  });

  it('marks none outside the three sections', () => {
    renderAt('/account');

    expect(current()).toEqual([]);
  });

  it.each(['Início', 'Tarefas', 'Organização'])(
    'with the sidebar collapsed, shows %s in a tooltip on focus',
    async (name) => {
      renderAt('/', ACME, { open: false });

      act(() => screen.getByRole('link', { name }).focus());

      // The popup of Base UI has no role of its own.
      await waitFor(() =>
        expect(
          document.querySelector('[data-slot="tooltip-content"]')?.textContent,
        ).toBe(name),
      );
    },
  );
});
