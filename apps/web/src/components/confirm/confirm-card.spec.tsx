import { render, screen } from '@testing-library/react';
import type { Route } from 'next';
import { ConfirmCard } from './confirm-card';

const renderCard = () =>
  render(
    <ConfirmCard
      question="Remover bia@example.com da Acme?"
      action={async () => {}}
      hidden={{
        organizationId: 'acme',
        userId: 'bia',
        email: 'bia@example.com',
      }}
      confirmLabel="Remover"
      backHref={'/organizations/acme?membersCursor=ana' as Route}
    />,
  );

describe('ConfirmCard', () => {
  it('asks the question', () => {
    renderCard();

    expect(screen.getByText('Remover bia@example.com da Acme?')).toBeDefined();
  });

  it('sends the hidden values with the button that confirms', () => {
    const { container } = renderCard();

    const form = container.querySelector('form')!;
    const button = screen.getByRole('button', { name: 'Remover' });
    expect(form.contains(button)).toBe(true);
    expect(button.getAttribute('type')).toBe('submit');
    expect(Object.fromEntries(new FormData(form))).toEqual({
      organizationId: 'acme',
      userId: 'bia',
      email: 'bia@example.com',
    });
  });

  it('goes back with a link, which changes nothing', () => {
    renderCard();

    expect(
      screen.getByRole('link', { name: 'Voltar' }).getAttribute('href'),
    ).toBe('/organizations/acme?membersCursor=ana');
  });
});
