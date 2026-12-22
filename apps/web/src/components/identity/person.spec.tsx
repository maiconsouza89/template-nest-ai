import { act, render, screen } from '@testing-library/react';
import { Person } from './person';

const ANA = { email: 'ana@example.com', name: 'Ana Souza' };
const BIA = { email: 'bia@example.com', name: null };

const avatarOf = (container: HTMLElement) =>
  container.querySelector('[data-slot=avatar]');
const lineOf = (container: HTMLElement, line: 'name' | 'email') =>
  container.querySelector(`[data-slot=person-${line}]`);

/** Focuses the lines of the person in `main`, and gives back the tooltip. */
async function tooltipOf(name: string) {
  const lines = screen.getByText(name).parentElement!;
  expect(lines.tabIndex).toBe(0);
  await act(async () => lines.focus());
  return (await screen.findByRole('main')).querySelector(
    '[data-slot=tooltip-content]',
  );
}

describe('Person', () => {
  it('shows the avatar of two letters, the name and, below it, the email', () => {
    const { container } = render(<Person person={ANA} />);

    expect(avatarOf(container)?.textContent).toBe('AS');
    expect(lineOf(container, 'name')?.textContent).toBe('Ana Souza');
    expect(lineOf(container, 'email')?.textContent).toBe('ana@example.com');
    expect(lineOf(container, 'name')?.classList).not.toContain(
      'text-muted-foreground',
    );
    expect(container.textContent).toBe('ASAna Souza ana@example.com');
  });

  it('shows "Sem nome" in gray, and not the email in its place, without a name', () => {
    const { container } = render(<Person person={BIA} />);

    expect(avatarOf(container)?.textContent).toBe('BI');
    expect(lineOf(container, 'name')?.textContent).toBe('Sem nome');
    expect(lineOf(container, 'name')?.classList).toContain(
      'text-muted-foreground',
    );
    expect(lineOf(container, 'email')?.textContent).toBe('bia@example.com');
  });

  it('leaves the avatar out of what is read', () => {
    const { container } = render(<Person person={ANA} />);

    expect(avatarOf(container)?.getAttribute('aria-hidden')).toBe('true');
  });

  it('cuts both lines with an ellipsis', () => {
    const { container } = render(<Person person={ANA} />);

    expect(lineOf(container, 'name')?.classList).toContain('truncate');
    expect(lineOf(container, 'email')?.classList).toContain('truncate');
  });

  it('opens the whole name and email in a tooltip when the keyboard reaches them', async () => {
    render(
      <main>
        <Person person={ANA} />
      </main>,
    );

    expect((await tooltipOf('Ana Souza'))?.textContent).toBe(
      'Ana Souzaana@example.com',
    );
  });

  it('opens the whole email alone in the tooltip of a person without a name', async () => {
    render(
      <main>
        <Person person={BIA} />
      </main>,
    );

    expect((await tooltipOf('Sem nome'))?.textContent).toBe('bia@example.com');
  });

  it('shows only the name without `email`, the email still in the tooltip', async () => {
    const { container } = render(
      <main>
        <Person person={ANA} email={false} />
      </main>,
    );

    expect(lineOf(container, 'email')).toBeNull();
    expect(container.textContent).toBe('ASAna Souza');
    expect((await tooltipOf('Ana Souza'))?.textContent).toBe(
      'Ana Souzaana@example.com',
    );
  });

  it.each([
    [undefined, 'Conta excluída'],
    ['Sem responsável', 'Sem responsável'],
  ])('shows, without a person and with `empty` %s, %s alone', (empty, text) => {
    const { container } = render(<Person person={null} empty={empty} />);

    expect(container.textContent).toBe(text);
    expect(avatarOf(container)).toBeNull();
  });

  it.each([
    [undefined, 'sm', 'text-sm', 'text-xs'],
    ['lg', 'lg', 'text-2xl', 'text-sm'],
  ] as const)(
    'has, in the size %s, the avatar %s, the name in %s and the email in %s',
    (size, avatar, name, email) => {
      const { container } = render(<Person person={ANA} size={size} />);

      expect(avatarOf(container)?.getAttribute('data-size')).toBe(avatar);
      expect(lineOf(container, 'name')?.classList).toContain(name);
      expect(lineOf(container, 'email')?.classList).toContain(email);
    },
  );
});
