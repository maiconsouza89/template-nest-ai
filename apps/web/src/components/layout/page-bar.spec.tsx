import { render, screen, within } from '@testing-library/react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { organizationTabPath } from '@/lib/navigation';
import { type Crumb, PageBar } from './page-bar';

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

function renderBar(
  crumbs: Crumb[],
  actions?: React.ReactNode,
  phoneActions?: boolean,
) {
  const { container } = render(
    <SidebarProvider>
      <PageBar crumbs={crumbs} actions={actions} phoneActions={phoneActions} />
    </SidebarProvider>,
  );
  return container;
}

const trail = () =>
  screen.getByRole('navigation', { name: 'Trilha de navegação' });

describe('PageBar', () => {
  it('CA-03 links each crumb but the last, which is the page', () => {
    renderBar([
      { label: 'Tarefas', href: '/tasks' },
      { label: 'Revisar contrato do fornecedor de logística' },
    ]);

    const items = within(trail()).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Tarefas',
      'Revisar contrato do fornecedor de logística',
    ]);
    const tasks = within(items[0]).getByRole('link', { name: 'Tarefas' });
    expect(tasks.getAttribute('href')).toBe('/tasks');
    expect(tasks.hasAttribute('aria-current')).toBe(false);
    const page = within(items[1]).getByText(
      'Revisar contrato do fornecedor de logística',
    );
    expect(page.getAttribute('aria-current')).toBe('page');
    expect(page.hasAttribute('href')).toBe(false);
    // The slash between them is not read.
    expect(trail().textContent).toBe(
      'Tarefas/Revisar contrato do fornecedor de logística',
    );
  });

  it('CA-02 marks a single crumb as the page', () => {
    renderBar([{ label: 'Tarefas' }]);

    const page = within(trail()).getByText('Tarefas');
    expect(page.getAttribute('aria-current')).toBe('page');
    expect(within(trail()).queryAllByRole('link', { name: /./ })).toEqual([
      page,
    ]);
  });

  it('CA-06 keeps the whole text of a crumb, cut only by CSS', () => {
    const title = 'a'.repeat(200);
    renderBar([{ label: 'Tarefas', href: '/tasks' }, { label: title }]);

    const page = within(trail()).getByText(title);
    expect(page.textContent).toBe(title);
    expect(page.className).toContain('truncate');
    // Only the page gives up its width: the section is never cut.
    const [section, last] = within(trail()).getAllByRole('listitem');
    expect(section.className).toContain('shrink-0');
    expect(section.className).not.toContain('min-w-0');
    expect(last.className).toContain('min-w-0');
  });

  it('CA-04 shrinks a crumb between the section and the page, with no fixed cap', () => {
    renderBar([
      { label: 'Organizações', href: '/organizations' },
      { label: 'b'.repeat(200), href: organizationTabPath('org-1', 'general') },
      { label: 'Membros' },
    ]);

    const [section, organization] = within(trail()).getAllByRole('listitem');
    expect(section.className).toContain('shrink-0');
    expect(organization.className).toContain('min-w-0');
    expect(organization.className).not.toMatch(/\bmax-w-/);
    expect(within(organization).getByRole('link').className).toContain(
      'truncate',
    );
  });

  it('puts the toggle of the sidebar before the breadcrumb', () => {
    renderBar([{ label: 'Início' }]);

    const toggle = screen.getByRole('button', { name: 'Recolher menu' });
    expect(
      toggle.compareDocumentPosition(trail()) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('puts the actions after the breadcrumb', () => {
    const container = renderBar(
      [{ label: 'Tarefas' }],
      <button type="button">Nova tarefa</button>,
    );

    const actions = container.querySelector('[data-slot="page-actions"]');
    expect(actions).not.toBeNull();
    expect(
      within(actions as HTMLElement).getByRole('button', {
        name: 'Nova tarefa',
      }),
    ).toBeDefined();
    expect(
      trail().compareDocumentPosition(actions as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('CA-25 hides the line of the actions on the phone without phoneActions', () => {
    const shown = renderBar(
      [{ label: 'Tarefas' }],
      <button type="button">Nova tarefa</button>,
    );
    expect(
      shown.querySelector('[data-slot="page-actions"]')?.className,
    ).not.toContain('max-md:hidden');

    const hidden = renderBar(
      [{ label: 'Tarefas' }],
      <button type="button">Nova tarefa</button>,
      false,
    );
    expect(
      hidden.querySelector('[data-slot="page-actions"]')?.className,
    ).toContain('max-md:hidden');
  });

  it('has no line of actions without them', () => {
    const container = renderBar([{ label: 'Início' }]);

    expect(container.querySelector('[data-slot="page-actions"]')).toBeNull();
  });

  it('CA-75 goes back to the section on the phone, before the actions, from a page below it', () => {
    const container = renderBar(
      [
        { label: 'Tarefas', href: '/tasks', back: 'Voltar às tarefas' },
        { label: 'Agendar reunião' },
      ],
      <button type="button">Editar</button>,
    );

    const back = container.querySelector('[data-slot="page-back"]');
    expect(back?.className).toContain('md:hidden');
    const link = within(back as HTMLElement).getByRole('link', {
      name: 'Voltar às tarefas',
    });
    expect(link.getAttribute('href')).toBe('/tasks');
    expect(link.className).toContain('h-11');
    // The arrow, before the text.
    expect(link.firstElementChild?.tagName).toBe('svg');
    const actions = container.querySelector('[data-slot="page-actions"]');
    // Each action 44px tall on the phone too.
    expect(actions?.className).toContain('max-md:*:h-11');
    expect(
      (back as HTMLElement).compareDocumentPosition(actions as HTMLElement) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('CA-75 has no link back on the section itself, nor without its text', () => {
    const section = renderBar([
      { label: 'Tarefas', href: '/tasks', back: 'Voltar às tarefas' },
    ]);
    expect(section.querySelector('[data-slot="page-back"]')).toBeNull();

    // As the area of the account: its crumb is a link, with no text back.
    const account = renderBar([
      { label: 'Conta', href: '/account' },
      { label: 'Perfil' },
    ]);
    expect(account.querySelector('[data-slot="page-back"]')).toBeNull();
  });
});
