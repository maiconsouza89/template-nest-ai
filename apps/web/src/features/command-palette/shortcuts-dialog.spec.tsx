import { act, render, screen, within } from '@testing-library/react';
import { closeShortcuts, openShortcuts } from './palette-store';
import { ShortcutsDialog } from './shortcuts-dialog';

afterEach(() => act(() => closeShortcuts()));

describe('ShortcutsDialog', () => {
  it('lists each shortcut with its keys', async () => {
    render(<ShortcutsDialog />);
    act(() => openShortcuts());

    const dialog = await screen.findByRole('dialog', {
      name: 'Atalhos do teclado',
    });

    const rows = [...dialog.querySelectorAll('dt')].map((term) => [
      term.textContent,
      [...term.nextElementSibling!.querySelectorAll('kbd')].map(
        (key) => key.textContent,
      ),
    ]);
    expect(rows).toEqual([
      ['Abrir a paleta de comandos', ['⌘K', 'Ctrl+K']],
      ['Nova tarefa', ['C']],
      ['Mostrar os atalhos', ['?']],
      ['Recolher o menu lateral', ['⌘B', 'Ctrl+B']],
    ]);
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeTruthy();
  });

  it('is closed until opened', () => {
    render(<ShortcutsDialog />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
