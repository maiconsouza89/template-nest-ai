import { render, screen } from '@testing-library/react';
import { HomeGreetingView } from './home-greeting-view';

describe('HomeGreetingView', () => {
  it('greets the account by the first word of its name, with its email', () => {
    render(<HomeGreetingView name="Ana Maria Souza" email="ana@example.com" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Olá, Ana!' }),
    ).toBeDefined();
    expect(screen.getByText('ana@example.com')).toBeDefined();
  });

  it('greets an account without a name with "Olá!", with its email', () => {
    render(<HomeGreetingView name={null} email="ana@example.com" />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Olá!' }),
    ).toBeDefined();
    expect(screen.getByText('ana@example.com')).toBeDefined();
  });

  it('greets without the name nor the email when the API did not answer', () => {
    const { container } = render(<HomeGreetingView />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Olá!' }),
    ).toBeDefined();
    expect(container.textContent).toBe('Olá!');
  });
});
