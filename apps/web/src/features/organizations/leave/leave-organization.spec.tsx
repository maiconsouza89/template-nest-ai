import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import type { Organization } from '../organization';
import { LeaveOrganization } from './leave-organization';

vi.mock('./actions', () => ({ leaveOrganizationAction: vi.fn() }));

const ACME: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'member',
  memberCount: 2,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  logoUrl: null,
};

const ONLY_OWNER =
  'Você é o único proprietário. Transfira a propriedade ou exclua a organização antes de sair.';

function openAs(organization: Organization) {
  render(<LeaveOrganization organization={organization} />);
  fireEvent.click(screen.getByRole('button', { name: 'Sair da organização' }));
}

describe('LeaveOrganization', () => {
  it('shows the card, with what leaving does', () => {
    render(<LeaveOrganization organization={ACME} />);

    const card = screen.getByRole('region', { name: 'Sair da organização' });
    expect(card.textContent).toContain(
      'Você deixa de ver as tarefas e os membros da Acme. Para voltar, alguém precisa convidar você de novo.',
    );
    expect(
      within(card).getByRole('button', { name: 'Sair da organização' }),
    ).toBeTruthy();
  });

  it('CA-25: asks before leaving, with the name of the organization', async () => {
    openAs(ACME);

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Sair da Acme?',
    });
    expect(
      within(dialog).getByRole('button', { name: 'Cancelar' }),
    ).toBeTruthy();
    const confirm = within(dialog).getByRole('button', { name: 'Sair' });
    expect(confirm.getAttribute('type')).toBe('submit');
    expect(confirm.closest('form')).toBeTruthy();
  });

  it('asks an owner of several before leaving', async () => {
    openAs({ ...ACME, role: 'owner', ownerCount: 2 });

    expect(
      await screen.findByRole('alertdialog', { name: 'Sair da Acme?' }),
    ).toBeTruthy();
  });

  it('CA-26: tells the only owner to transfer or delete first', async () => {
    openAs({ ...ACME, role: 'owner', ownerCount: 1 });

    const dialog = await screen.findByRole('dialog', { name: 'Sair da Acme?' });
    expect(dialog.textContent).toContain(ONLY_OWNER);
    expect(
      within(dialog)
        .getByRole('link', { name: 'Transferir a propriedade' })
        .getAttribute('href'),
    ).toBe('#transfer-ownership');
    expect(within(dialog).queryByRole('button', { name: 'Sair' })).toBeNull();
    expect(dialog.querySelector('form')).toBeNull();
  });

  it('closes the dialog of the only owner by its link', async () => {
    openAs({ ...ACME, role: 'owner', ownerCount: 1 });
    const dialog = await screen.findByRole('dialog', { name: 'Sair da Acme?' });

    fireEvent.click(
      within(dialog).getByRole('link', { name: 'Transferir a propriedade' }),
    );

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
