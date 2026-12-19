import { render, screen, within } from '@testing-library/react';
import {
  SettingsCard,
  SettingsCardContent,
  SettingsCardFooter,
} from './settings-card';

const footerOf = (card: HTMLElement) =>
  card.querySelector<HTMLElement>('[data-slot="settings-card-footer"]');

describe('SettingsCard', () => {
  it('is a region named by its title, with the content and the footer', () => {
    render(
      <SettingsCard title="Senha">
        <SettingsCardContent>
          <p>Os campos</p>
        </SettingsCardContent>
        <SettingsCardFooter>
          <button type="submit">Alterar senha</button>
        </SettingsCardFooter>
      </SettingsCard>,
    );

    const card = screen.getByRole('region', { name: 'Senha' });
    expect(
      within(card).getByRole('heading', { level: 2, name: 'Senha' }),
    ).toBeDefined();
    expect(within(card).getByText('Os campos')).toBeDefined();
    const footer = footerOf(card);
    expect(
      within(footer!).getByRole('button', { name: 'Alterar senha' }),
    ).toBeDefined();
  });

  it('gives the title the id of `headingId`', () => {
    render(
      <SettingsCard title="Sessões ativas" headingId="active-sessions-title">
        <SettingsCardContent>
          <ul aria-labelledby="active-sessions-title" />
        </SettingsCardContent>
      </SettingsCard>,
    );

    expect(screen.getByRole('heading', { level: 2 }).id).toBe(
      'active-sessions-title',
    );
    expect(screen.getByRole('list', { name: 'Sessões ativas' })).toBeDefined();
  });

  it('has no footer without one', () => {
    render(
      <SettingsCard title="Email">
        <SettingsCardContent>
          <p>O email</p>
        </SettingsCardContent>
      </SettingsCard>,
    );

    expect(footerOf(screen.getByRole('region', { name: 'Email' }))).toBeNull();
  });

  it('puts the hint of the footer before the button', () => {
    render(
      <SettingsCard title="Nome">
        <SettingsCardFooter hint="Até 100 caracteres.">
          <button type="submit">Salvar</button>
        </SettingsCardFooter>
      </SettingsCard>,
    );

    const footer = footerOf(screen.getByRole('region', { name: 'Nome' }));
    expect(footer?.textContent).toBe('Até 100 caracteres.Salvar');
  });
});
