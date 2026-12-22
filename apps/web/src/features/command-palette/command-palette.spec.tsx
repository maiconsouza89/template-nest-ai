import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { useRouter } from 'next/navigation';
import {
  CommandPalette,
  type CommandPaletteProps,
  type PaletteTaskSearch,
} from './command-palette';
import { closePalette, closeShortcuts, openPalette } from './palette-store';

vi.mock('next/navigation', () => ({ useRouter: vi.fn() }));

// What cmdk needs of the browser, which jsdom does not have.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView ??= () => {};
});

const push = vi.fn();
const ACME = { id: 'acme', name: 'Acme' };
const BETA = { id: 'beta', name: 'Cliente Beta' };
const OWNER = { organization: { id: ACME.id, canInvite: true } };
const FIELD = 'Buscar tarefas, pessoas ou ações…';

beforeEach(() => {
  push.mockReset();
  vi.mocked(useRouter).mockReturnValue({ push } as never);
  act(() => {
    closePalette();
    closeShortcuts();
  });
});

/** Renders the palette with `props`, and opens it. */
async function renderOpen(props: CommandPaletteProps = {}) {
  render(<CommandPalette {...props} />);
  act(() => openPalette());
  return screen.findByRole('dialog', { name: 'Paleta de comandos' });
}

const field = () => screen.getByRole('combobox', { name: FIELD });
const type = (text: string) =>
  fireEvent.change(field(), { target: { value: text } });
const group = (name: string) => screen.queryByRole('group', { name });
/** The note of the search of `text`, in sight in the list. */
const listNote = (text: string) =>
  within(screen.getByRole('listbox')).queryByText(text);
/** The status of the palette, which a screen reader tells. */
const status = () =>
  within(screen.getByRole('dialog', { name: 'Paleta de comandos' })).getByRole(
    'status',
  );
const optionNames = (name: string) =>
  within(group(name)!)
    .getAllByRole('option')
    .map((option) => option.textContent);

/** A search that answers when the test says, with what the test gives. */
function deferredSearch() {
  const answers: ((answer: PaletteTaskSearch) => void)[] = [];
  const searchTasks = vi.fn(
    () =>
      new Promise<PaletteTaskSearch>((resolve) => {
        answers.push(resolve);
      }),
  );
  return { searchTasks, answers };
}

const found = (...titles: string[]): PaletteTaskSearch => ({
  ok: true,
  items: titles.map((title, index) => ({
    id: `t${index}`,
    title,
    statusLabel: 'A fazer',
  })),
});

describe('CommandPalette', () => {
  it('lists the pages and the actions of the organization, for who may invite', async () => {
    await renderOpen(OWNER);

    expect(optionNames('Ir para')).toEqual([
      'Início',
      'Tarefas',
      'Membros',
      'Convites',
      'Conta',
    ]);
    expect(optionNames('Ações')).toEqual([
      'Nova tarefaC',
      'Convidar pessoa',
      'Trocar de organização…',
      'Tema: Claro',
      'Tema: Escuro',
      'Tema: Sistema',
    ]);
    expect(group('Tarefas')).toBeNull();
    expect(field()).toHaveProperty('value', '');
  });

  it('leaves the invitations out for who may not invite', async () => {
    await renderOpen({ organization: { id: ACME.id, canInvite: false } });

    expect(optionNames('Ir para')).not.toContain('Convites');
    expect(optionNames('Ações')).not.toContain('Convidar pessoa');
  });

  it('without an organization, has none of its pages and searches nothing', async () => {
    const searchTasks = vi.fn();
    await renderOpen({ searchTasks });

    expect(optionNames('Ir para')).toEqual(['Início', 'Conta']);
    expect(optionNames('Ações')).toEqual([
      'Tema: Claro',
      'Tema: Escuro',
      'Tema: Sistema',
    ]);

    type('contr');

    await waitFor(() => expect(listNote('Nenhum resultado.')).toBeTruthy());
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(searchTasks).not.toHaveBeenCalled();
  });

  it('filters the options by the text, and searches the tasks after a pause', async () => {
    const { searchTasks, answers } = deferredSearch();
    await renderOpen({ ...OWNER, searchTasks });

    type('tema');

    expect(group('Ir para')).toBeNull();
    expect(optionNames('Ações')).toEqual([
      'Tema: Claro',
      'Tema: Escuro',
      'Tema: Sistema',
    ]);
    expect(listNote('Buscando tarefas…')).toBeTruthy();
    expect(searchTasks).not.toHaveBeenCalled();
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(1));
    expect(searchTasks).toHaveBeenCalledWith('tema', '/');

    act(() => answers[0](found('Revisar o tema')));

    expect(await screen.findByRole('group', { name: 'Tarefas' })).toBeTruthy();
    expect(optionNames('Tarefas')).toEqual(['Revisar o temaA fazer']);
    expect(listNote('Buscando tarefas…')).toBeNull();
  });

  it('ignores an answer older than the last typing', async () => {
    const { searchTasks, answers } = deferredSearch();
    await renderOpen({ ...OWNER, searchTasks });

    type('rel');
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(1));
    type('relat');
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(2));
    act(() => answers[1](found('Relatório novo')));
    act(() => answers[0](found('Relatório velho', 'Relação')));

    expect(await screen.findByRole('group', { name: 'Tarefas' })).toBeTruthy();
    expect(optionNames('Tarefas')).toEqual(['Relatório novoA fazer']);
  });

  it('does not show what it found in an opening before, nor for another organization', async () => {
    const { searchTasks, answers } = deferredSearch();
    const { rerender } = render(
      <CommandPalette {...OWNER} searchTasks={searchTasks} />,
    );
    act(() => openPalette());
    await screen.findByRole('dialog', { name: 'Paleta de comandos' });
    type('relat');
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(1));
    act(() => answers[0](found('Relatório da Acme')));
    expect(await screen.findByRole('group', { name: 'Tarefas' })).toBeTruthy();

    act(() => closePalette());
    rerender(
      <CommandPalette
        organization={{ id: BETA.id, canInvite: true }}
        searchTasks={searchTasks}
      />,
    );
    act(() => openPalette());
    await screen.findByRole('dialog', { name: 'Paleta de comandos' });
    type('relat');

    expect(listNote('Buscando tarefas…')).toBeTruthy();
    expect(group('Tarefas')).toBeNull();
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(2));
    act(() => answers[1](found('Relatório da Beta')));
    expect(await screen.findByRole('group', { name: 'Tarefas' })).toBeTruthy();
    expect(optionNames('Tarefas')).toEqual(['Relatório da BetaA fazer']);
  });

  it('tells it could not search, and keeps the options', async () => {
    const { searchTasks, answers } = deferredSearch();
    await renderOpen({ ...OWNER, searchTasks });

    type('conta');
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(1));
    act(() => answers[0]({ ok: false }));

    await waitFor(() =>
      expect(listNote('Não foi possível buscar as tarefas.')).toBeTruthy(),
    );
    expect(optionNames('Ir para')).toEqual(['Conta']);
    expect(group('Tarefas')).toBeNull();
    expect(listNote('Nenhum resultado.')).toBeNull();
  });

  it('tells a screen reader it searches and that it failed, not at each key', async () => {
    const { searchTasks, answers } = deferredSearch();
    await renderOpen({ ...OWNER, searchTasks });
    expect(status().textContent).toBe('');

    type('rel');
    expect(status().textContent).toBe('Buscando tarefas…');
    const told = status().firstChild;
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(1));
    type('relat');

    // The same text, not changed by the key: nothing new to tell.
    expect(status().firstChild).toBe(told);
    expect(status().textContent).toBe('Buscando tarefas…');
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(2));
    act(() => answers[1](found('Relatório')));
    await screen.findByRole('group', { name: 'Tarefas' });
    expect(status().textContent).toBe('');

    type('relato');
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(3));
    act(() => answers[2]({ ok: false }));
    await waitFor(() =>
      expect(status().textContent).toBe('Não foi possível buscar as tarefas.'),
    );
  });

  it('says there is nothing only once the search answered', async () => {
    const { searchTasks, answers } = deferredSearch();
    await renderOpen({ ...OWNER, searchTasks });

    type('zzz');
    expect(listNote('Nenhum resultado.')).toBeNull();
    await waitFor(() => expect(searchTasks).toHaveBeenCalledTimes(1));
    expect(status().textContent).toBe('Buscando tarefas…');
    act(() => answers[0](found()));

    await waitFor(() => expect(listNote('Nenhum resultado.')).toBeTruthy());
    // Told to a screen reader too, once the search answered.
    expect(status().textContent).toBe('Nenhum resultado.');
  });

  it('tells a screen reader nothing was found, also without a search of the tasks', async () => {
    await renderOpen();
    expect(status().textContent).toBe('');

    type('contr');

    await waitFor(() => expect(status().textContent).toBe('Nenhum resultado.'));
    type('contra');
    expect(status().textContent).toBe('Nenhum resultado.');
    type('conta');
    expect(status().textContent).toBe('');
  });

  it('opens a task found', async () => {
    const searchTasks = vi.fn(async () => found('Revisar contrato'));
    await renderOpen({ ...OWNER, searchTasks });

    type('contr');
    fireEvent.click(
      await screen.findByRole('option', { name: /Revisar contrato/ }),
    );

    expect(push).toHaveBeenCalledWith('/tasks/t0');
  });

  it('lists the organizations, the active one checked, and goes back by Backspace', async () => {
    await renderOpen({ ...OWNER, organizations: [ACME, BETA] });

    fireEvent.click(
      screen.getByRole('option', { name: 'Trocar de organização…' }),
    );

    const organizations = within(group('Trocar de organização')!).getAllByRole(
      'option',
    );
    expect(organizations.map((option) => option.textContent)).toEqual([
      'Acme',
      'Cliente Beta',
    ]);
    expect(organizations[0].getAttribute('aria-label')).toBe('Acme, ativa');
    expect(organizations[1].hasAttribute('aria-label')).toBe(false);
    expect(group('Ir para')).toBeNull();
    expect(field()).toHaveProperty('value', '');

    type('beta');
    expect(optionNames('Trocar de organização')).toEqual(['Cliente Beta']);
    type('');
    fireEvent.keyDown(field(), { key: 'Backspace' });

    expect(group('Trocar de organização')).toBeNull();
    expect(optionNames('Ir para')).toContain('Início');
  });

  it('switches the organization by the action, and closes', async () => {
    const chooseOrganization = vi.fn(async () => {});
    await renderOpen({
      ...OWNER,
      organizations: [ACME, BETA],
      chooseOrganization,
    });
    fireEvent.click(
      screen.getByRole('option', { name: 'Trocar de organização…' }),
    );

    fireEvent.click(screen.getByRole('option', { name: 'Cliente Beta' }));

    await waitFor(() => expect(chooseOrganization).toHaveBeenCalledTimes(1));
    const form = (chooseOrganization.mock.calls[0] as unknown[])[0] as FormData;
    expect(form.get('organizationId')).toBe(BETA.id);
    expect(form.get('redirectTo')).toBeNull();
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Paleta de comandos' }),
      ).toBeNull(),
    );
  });

  it('opens again on the pages and the actions, with the field empty', async () => {
    await renderOpen({ ...OWNER, organizations: [ACME, BETA] });
    fireEvent.click(
      screen.getByRole('option', { name: 'Trocar de organização…' }),
    );
    type('acm');

    act(() => closePalette());
    act(() => openPalette());

    await screen.findByRole('group', { name: 'Ir para' });
    expect(group('Trocar de organização')).toBeNull();
    expect(field()).toHaveProperty('value', '');
  });

  it('opens by Control+K and closes by it, and opens a new task by C', async () => {
    render(<CommandPalette {...OWNER} />);

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(
      await screen.findByRole('dialog', { name: 'Paleta de comandos' }),
    ).toBeTruthy();
    fireEvent.keyDown(field(), { key: 'k', ctrlKey: true });
    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Paleta de comandos' }),
      ).toBeNull(),
    );

    fireEvent.keyDown(document.body, { key: 'c' });
    expect(push).toHaveBeenCalledWith('/tasks/new');
  });

  it('opens the shortcuts by ?', async () => {
    render(<CommandPalette />);

    fireEvent.keyDown(document.body, { key: '?' });

    expect(
      await screen.findByRole('dialog', { name: 'Atalhos do teclado' }),
    ).toBeTruthy();
  });
});
