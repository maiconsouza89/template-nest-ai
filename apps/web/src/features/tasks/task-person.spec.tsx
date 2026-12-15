import { act, render, screen } from '@testing-library/react';
import { TaskPerson } from './task-person';

const BIA = {
  id: '0198c0de-0000-7000-8000-000000000003',
  email: 'bia@example.com',
};

describe('TaskPerson', () => {
  it('shows the initial of the email, in capital, and the email', () => {
    const { container } = render(<TaskPerson person={BIA} />);

    expect(container.querySelector('[data-slot=avatar]')?.textContent).toBe(
      'B',
    );
    expect(screen.getByText('bia@example.com')).toBeDefined();
    expect(container.textContent).toBe('Bbia@example.com');
  });

  it('leaves the initial out of what is read', () => {
    const { container } = render(<TaskPerson person={BIA} />);

    expect(
      container
        .querySelector('[data-slot=avatar]')
        ?.getAttribute('aria-hidden'),
    ).toBe('true');
  });

  it('opens the whole email in a tooltip when the keyboard reaches it', async () => {
    render(
      <main>
        <TaskPerson person={BIA} />
      </main>,
    );
    const email = screen.getByText('bia@example.com');

    expect(email.tabIndex).toBe(0);
    await act(async () => email.focus());

    expect(
      (await screen.findByRole('main')).querySelector(
        '[data-slot=tooltip-content]',
      )?.textContent,
    ).toBe('bia@example.com');
  });

  it.each(['Sem responsável', 'Conta excluída'])(
    'shows %s without a person, and no avatar',
    (empty) => {
      const { container } = render(<TaskPerson person={null} empty={empty} />);

      expect(container.textContent).toBe(empty);
      expect(container.querySelector('[data-slot=avatar]')).toBeNull();
    },
  );
});
