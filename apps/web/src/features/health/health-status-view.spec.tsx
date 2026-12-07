import { render, screen } from '@testing-library/react';
import { HealthStatusView } from './health-status-view';

describe('HealthStatusView', () => {
  it('shows the API and the database up', () => {
    render(<HealthStatusView health={{ api: 'up', database: 'up' }} />);

    expect(screen.getByText('API no ar')).toBeDefined();
    expect(screen.getByText('Banco de dados no ar')).toBeDefined();
  });

  it('shows the database down', () => {
    render(<HealthStatusView health={{ api: 'up', database: 'down' }} />);

    expect(screen.getByText('API no ar')).toBeDefined();
    expect(screen.getByText('Banco de dados fora do ar')).toBeDefined();
  });

  it('shows the API unavailable and the database unknown', () => {
    render(<HealthStatusView health={{ api: 'down', database: 'unknown' }} />);

    expect(screen.getByText('API indisponível')).toBeDefined();
    expect(
      screen.getByText('Banco de dados: estado desconhecido'),
    ).toBeDefined();
  });
});
