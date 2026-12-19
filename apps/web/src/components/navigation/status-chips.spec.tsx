import { render, screen, within } from '@testing-library/react';
import { StatusChips } from './status-chips';

// jsdom measures nothing: the line is never resized.
beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
});

afterAll(() => vi.unstubAllGlobals());

const CHIPS = [
  { href: '/tasks', label: 'Todas', count: 12, current: true },
  { href: '/tasks?status=todo', label: 'A fazer', count: 5, current: false },
] as const;

describe('StatusChips', () => {
  it('CA-10 links each chip, in a navigation, the current one marked', () => {
    render(<StatusChips label="Status das tarefas" chips={[...CHIPS]} />);

    const nav = screen.getByRole('navigation', { name: 'Status das tarefas' });
    const links = within(nav).getAllByRole('link');
    expect(
      links.map((link) => [
        link.getAttribute('href'),
        link.getAttribute('aria-current'),
      ]),
    ).toEqual([
      ['/tasks', 'page'],
      ['/tasks?status=todo', null],
    ]);
  });

  it('CA-10 puts the count in a badge apart, the name of the link the label and the count', () => {
    render(<StatusChips label="Status das tarefas" chips={[...CHIPS]} />);

    expect(screen.getByRole('link', { name: 'Todas 12' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'A fazer 5' })).toBeDefined();
    expect(
      Array.from(
        document.querySelectorAll('[data-slot="status-chip-count"]'),
        (badge) => badge.textContent,
      ),
    ).toEqual(['12', '5']);
  });

  it('has no badge without a count', () => {
    render(
      <StatusChips
        label="Status das tarefas"
        chips={CHIPS.map(({ href, label, current }) => ({
          href,
          label,
          current,
        }))}
      />,
    );

    expect(screen.getByRole('link', { name: 'Todas' })).toBeDefined();
    expect(
      document.querySelector('[data-slot="status-chip-count"]'),
    ).toBeNull();
  });

  it('CA-26 fades the edge of the line, hidden from assistive technology', () => {
    render(<StatusChips label="Status das tarefas" chips={[...CHIPS]} />);

    const fade = document.querySelector('[data-slot="status-chips-fade"]');
    expect(fade?.getAttribute('aria-hidden')).toBe('true');
    expect(fade?.className).toContain('md:hidden');
  });
});
