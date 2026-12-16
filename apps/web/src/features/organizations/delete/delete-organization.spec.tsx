import { fireEvent, render, screen, within } from '@testing-library/react';
import type { Organization } from '../organization';
import { DeleteOrganization } from './delete-organization';

vi.mock('./actions', () => ({ deleteOrganizationAction: vi.fn() }));

const ACME: Pick<Organization, 'id' | 'name' | 'role'> = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'owner',
};

async function openDialog() {
  render(<DeleteOrganization organization={ACME} />);
  fireEvent.click(
    screen.getByRole('button', { name: 'Excluir a organização' }),
  );
  return screen.findByRole('dialog', { name: 'Excluir a Acme?' });
}

const type = (dialog: HTMLElement, text: string) =>
  fireEvent.change(
    within(dialog).getByLabelText('Digite Acme para confirmar'),
    {
      target: { value: text },
    },
  );

const confirm = (dialog: HTMLElement) =>
  within(dialog).getByRole('button', {
    name: 'Excluir',
  }) as HTMLButtonElement;

describe('DeleteOrganization', () => {
  it('shows the card to an owner, with what deleting does', () => {
    render(<DeleteOrganization organization={ACME} />);

    const card = screen.getByRole('region', { name: 'Excluir a organização' });
    expect(card.textContent).toContain(
      'Apaga a Acme, com as tarefas, os membros e os convites, para sempre. Não dá para desfazer.',
    );
  });

  it('shows nothing to another role', () => {
    const { container } = render(
      <DeleteOrganization organization={{ ...ACME, role: 'admin' }} />,
    );

    expect(container.innerHTML).toBe('');
  });

  it('CA-29: holds "Excluir" until the name is typed exactly', async () => {
    const dialog = await openDialog();
    expect(dialog.textContent).toContain(
      'As tarefas, os membros e os convites da Acme serão apagados para sempre. Não dá para desfazer.',
    );
    expect(confirm(dialog).disabled).toBe(true);

    type(dialog, 'Acm');
    expect(confirm(dialog).disabled).toBe(true);

    type(dialog, 'Acme');
    expect(confirm(dialog).disabled).toBe(false);
    expect(confirm(dialog).type).toBe('submit');
  });

  it('does not ignore the case nor the spaces', async () => {
    const dialog = await openDialog();

    for (const text of ['acme', 'ACME', ' Acme', 'Acme ']) {
      type(dialog, text);
      expect(confirm(dialog).disabled).toBe(true);
    }
  });
});
