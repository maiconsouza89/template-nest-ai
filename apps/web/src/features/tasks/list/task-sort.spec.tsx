import { fireEvent, render, screen } from '@testing-library/react';
import { TaskSort } from './task-sort';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const openMenu = async (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
  return screen.findAllByRole('menuitemradio');
};

// The name of the option checked.
const checked = () =>
  screen
    .getAllByRole('menuitemradio')
    .filter((option) => option.getAttribute('aria-checked') === 'true')
    .map((option) => option.textContent);

describe('TaskSort', () => {
  beforeEach(() => push.mockReset());

  it('offers the three orders, the newest first checked by default', async () => {
    render(<TaskSort sort="newest" />);

    const options = await openMenu('Ordenação: Mais recentes');

    expect(options.map((option) => option.textContent)).toEqual([
      'Mais recentes',
      'Mais antigas',
      'Prazo mais próximo',
    ]);
    expect(checked()).toEqual(['Mais recentes']);
  });

  it('shows and checks the order of now', async () => {
    render(<TaskSort sort="due" />);

    expect(
      screen.getByRole('button', { name: 'Ordenação: Prazo mais próximo' })
        .textContent,
    ).toBe('Prazo mais próximo');
    await openMenu('Ordenação: Prazo mais próximo');
    expect(checked()).toEqual(['Prazo mais próximo']);
  });

  it('goes to the list in the order chosen, keeping the tab and the search', async () => {
    render(<TaskSort status="todo" q="relat" sort="newest" />);
    await openMenu('Ordenação: Mais recentes');

    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Prazo mais próximo' }),
    );

    expect(push).toHaveBeenCalledWith('/tasks?status=todo&q=relat&sort=due');
  });

  it('stays when the order of now is chosen', async () => {
    render(<TaskSort sort="oldest" />);
    await openMenu('Ordenação: Mais antigas');

    fireEvent.click(
      screen.getByRole('menuitemradio', { name: 'Mais antigas' }),
    );

    expect(push).not.toHaveBeenCalled();
  });
});
