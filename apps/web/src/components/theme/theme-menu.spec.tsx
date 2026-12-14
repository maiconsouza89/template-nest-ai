import { fireEvent, render, screen } from '@testing-library/react';
import {
  DropdownMenu,
  DropdownMenuContent,
} from '@/components/ui/dropdown-menu';
import { ThemeMenu } from './theme-menu';

// The item in an open menu, as the account menu has it.
const renderMenu = () =>
  render(
    <DropdownMenu open>
      <DropdownMenuContent>
        <ThemeMenu />
      </DropdownMenuContent>
    </DropdownMenu>,
  );

const openThemes = async () => {
  fireEvent.click(screen.getByRole('menuitem', { name: 'Tema' }));
  return screen.findAllByRole('menuitemradio');
};

const html = () => document.documentElement;

// The name of the option checked.
const checked = () =>
  screen
    .getAllByRole('menuitemradio')
    .find((option) => option.getAttribute('aria-checked') === 'true')
    ?.textContent;

describe('ThemeMenu', () => {
  beforeEach(() => {
    localStorage.clear();
    html().className = '';
  });

  it('offers Claro, Escuro and Sistema, with Sistema checked by default', async () => {
    renderMenu();

    const options = await openThemes();

    expect(options.map((option) => option.textContent)).toEqual([
      'Claro',
      'Escuro',
      'Sistema',
    ]);
    expect(checked()).toBe('Sistema');
  });

  it('checks the stored choice', async () => {
    localStorage.setItem('theme', 'light');
    renderMenu();

    await openThemes();

    expect(checked()).toBe('Claro');
  });

  it('keeps Escuro and puts its class on the html', async () => {
    renderMenu();
    await openThemes();

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Escuro' }));

    expect(localStorage.getItem('theme')).toBe('dark');
    expect(html().classList.contains('dark')).toBe(true);
    expect(checked()).toBe('Escuro');
  });

  it('forgets the choice for Sistema and takes the class out', async () => {
    localStorage.setItem('theme', 'light');
    html().classList.add('light');
    renderMenu();
    await openThemes();

    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Sistema' }));

    expect(localStorage.getItem('theme')).toBeNull();
    expect(html().classList.contains('light')).toBe(false);
  });
});
