import { render, screen, within } from '@testing-library/react';
import { DangerZone, DangerZoneRow } from './danger-card';

describe('DangerZone', () => {
  it('is one box with no role, each row a region named by its title', () => {
    const { container } = render(
      <DangerZone>
        <DangerZoneRow
          title="Sair da organização"
          description="Você deixa de ver as tarefas."
          action={<button type="button">Sair da organização</button>}
        />
        <DangerZoneRow
          id="transfer-ownership"
          title="Transferir a propriedade"
          description="Convide alguém antes de transferir."
        />
      </DangerZone>,
    );

    const zone = container.querySelector('[data-slot="danger-zone"]')!;
    expect(zone.getAttribute('role')).toBeNull();
    expect(zone.className).toContain('border-destructive');
    const rows = screen.getAllByRole('region');
    expect(rows.map((row) => zone.contains(row))).toEqual([true, true]);

    const leave = screen.getByRole('region', { name: 'Sair da organização' });
    expect(leave.textContent).toContain('Você deixa de ver as tarefas.');
    expect(
      within(leave).getByRole('button', { name: 'Sair da organização' }),
    ).toBeDefined();

    const transfer = screen.getByRole('region', {
      name: 'Transferir a propriedade',
    });
    expect(transfer.id).toBe('transfer-ownership');
    expect(within(transfer).queryByRole('button')).toBeNull();
  });

  it('puts what goes below the row after the title, the description and the action', () => {
    render(
      <DangerZoneRow
        title="Excluir conta"
        description="Apaga a sua conta."
        action={
          <button type="button" disabled>
            Excluir conta
          </button>
        }
      >
        <div role="alert">Você é o único proprietário.</div>
      </DangerZoneRow>,
    );

    const row = screen.getByRole('region', { name: 'Excluir conta' });
    expect(row.textContent).toBe(
      'Excluir contaApaga a sua conta.Excluir contaVocê é o único proprietário.',
    );
    expect(row.lastElementChild?.getAttribute('role')).toBe('alert');
  });
});
