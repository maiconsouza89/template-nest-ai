import { render, screen, within } from '@testing-library/react';
import { TransferOwnershipCard } from './transfer-ownership-card';

vi.mock('./actions', () => ({ transferOwnershipAction: vi.fn() }));

const ACME = { id: '0198c0de-0000-7000-8000-000000000010', name: 'Acme' };
const CAIO = {
  id: '0198c0de-0000-7000-8000-000000000003',
  email: 'caio@example.com',
  name: 'Caio Ribeiro',
};

const card = () =>
  screen.getByRole('region', { name: 'Transferir a propriedade' });

describe('TransferOwnershipCard', () => {
  it('CA-27: has the button that opens the dialog, with candidates', () => {
    render(<TransferOwnershipCard organization={ACME} candidates={[CAIO]} />);

    expect(card().id).toBe('transfer-ownership');
    expect(card().textContent).toContain(
      'Passe o seu papel de proprietário a outro membro. Você passa a ser administrador da Acme.',
    );
    expect(
      within(card()).getByRole('button', { name: 'Transferir a propriedade' }),
    ).toBeTruthy();
  });

  it('CA-28: tells what to do first, with no button, without candidates', () => {
    render(<TransferOwnershipCard organization={ACME} candidates={[]} />);

    expect(card().id).toBe('transfer-ownership');
    expect(card().textContent).toContain(
      'Convide alguém ou promova um membro antes de transferir.',
    );
    expect(within(card()).queryByRole('button')).toBeNull();
  });

  it('tells the members could not be read, with no button', () => {
    render(<TransferOwnershipCard organization={ACME} candidates={null} />);

    expect(card().textContent).toContain(
      'Não foi possível carregar os membros.',
    );
    expect(within(card()).queryByRole('button')).toBeNull();
  });
});
