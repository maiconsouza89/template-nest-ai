import { render, screen } from '@testing-library/react';
import { HomeGreetingView } from './home-greeting-view';

describe('HomeGreetingView', () => {
  it('greets the account, with its email', () => {
    render(<HomeGreetingView email="ana@example.com" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Olá!' }),
    ).toBeDefined();
    expect(screen.getByText('ana@example.com')).toBeDefined();
  });

  it('greets without the email when there is none', () => {
    const { container } = render(<HomeGreetingView />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Olá!' }),
    ).toBeDefined();
    expect(container.textContent).toBe('Olá!');
  });
});
