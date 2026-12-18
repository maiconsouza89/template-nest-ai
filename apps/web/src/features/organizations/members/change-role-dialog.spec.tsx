import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Member } from '../organization';
import { ChangeRoleDialog } from './change-role-dialog';

vi.mock('./actions', () => ({ changeRoleAction: vi.fn() }));

const ACME = { id: '0198c0de-0000-7000-8000-000000000010', name: 'Acme' };
const ANA: Member = {
  userId: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
  name: null,
  role: 'owner',
  joinedAt: '2026-12-01T12:00:00.000Z',
  photoUrl: null,
};
const BIA: Member = {
  ...ANA,
  userId: 'bia',
  email: 'bia@example.com',
  name: null,
  role: 'member',
};

const STEP_DOWN = 'Deixar de ser proprietário';

const renderDialog = (member: Member, self = false) =>
  render(
    <ChangeRoleDialog
      organization={ACME}
      member={member}
      self={self}
      open
      onOpenChange={() => {}}
    />,
  );

const save = () => screen.getByRole('button', { name: 'Salvar' });

/** Chooses the role of `name` in the field "Papel". */
async function choose(name: string) {
  fireEvent.click(screen.getByLabelText('Papel'));
  const option = await screen.findByRole('option', { name });
  // By the keyboard: a click alone, without the pointer, chooses nothing.
  await act(async () => {
    option.focus();
    fireEvent.keyDown(option, { key: 'Enter' });
  });
}

describe('ChangeRoleDialog', () => {
  it('asks the role of the member, offering the three', async () => {
    renderDialog(BIA);

    expect(
      screen.getByRole('dialog', { name: 'Mudar papel de bia@example.com' }),
    ).toBeDefined();
    expect(
      screen.getByText('Escolha o papel de bia@example.com na Acme.'),
    ).toBeDefined();
    fireEvent.click(screen.getByLabelText('Papel'));
    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Proprietário',
      'Administrador',
      'Membro',
    ]);
  });

  it('sends the member, and waits for another role to save', async () => {
    renderDialog(BIA);
    const form = save().closest('form')!;

    expect(Object.fromEntries(new FormData(form))).toMatchObject({
      organizationId: ACME.id,
      userId: 'bia',
      email: 'bia@example.com',
      role: 'member',
    });
    expect(save()).toHaveProperty('disabled', true);

    await choose('Administrador');

    expect(save()).toHaveProperty('disabled', false);
    expect(new FormData(form).get('role')).toBe('admin');
    expect(screen.queryByText(STEP_DOWN)).toBeNull();

    await choose('Membro');

    expect(save()).toHaveProperty('disabled', true);
  });

  it('warns the owner who chooses another role in their own row', async () => {
    renderDialog(ANA, true);
    expect(screen.getByText('Escolha o seu papel na Acme.')).toBeDefined();
    expect(screen.queryByText(STEP_DOWN)).toBeNull();

    await choose('Administrador');

    expect(screen.getByText(STEP_DOWN)).toBeDefined();
    expect(
      screen.getByText(
        'Você passa a ser administrador e deixa de poder mudar papéis, transferir e excluir a Acme.',
      ),
    ).toBeDefined();

    await choose('Proprietário');

    expect(screen.queryByText(STEP_DOWN)).toBeNull();
  });
});
