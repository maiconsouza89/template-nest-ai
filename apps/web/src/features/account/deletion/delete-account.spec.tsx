import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { deleteAccountAction } from './actions';
import { DeleteAccount } from './delete-account';
import type { PreviewOrganization } from './read-deletion-preview.api';

vi.mock('./actions', () => ({ deleteAccountAction: vi.fn() }));

const SOLO = { id: '0198c0de-0000-7000-8000-000000000012', name: 'Solo' };
const TO_DELETE =
  'Estas organizações, em que você é o único membro, serão excluídas junto, com as tarefas delas:';

const openDialog = () => {
  fireEvent.click(screen.getByRole('button', { name: 'Excluir conta' }));
  return screen.findByRole('dialog', { name: 'Excluir a sua conta?' });
};

const renderDialog = (organizationsToDelete: PreviewOrganization[] = []) => {
  render(<DeleteAccount organizationsToDelete={organizationsToDelete} />);
  return openDialog();
};

const passwordOf = (dialog: HTMLElement) =>
  within(dialog).getByLabelText<HTMLInputElement>('Senha');
const confirmOf = (dialog: HTMLElement) =>
  within(dialog).getByRole<HTMLButtonElement>('button', {
    name: 'Excluir conta',
  });

/** Types a password in the dialog and confirms it. */
async function confirm(dialog: HTMLElement) {
  fireEvent.change(passwordOf(dialog), { target: { value: 'uma-senha' } });
  await act(async () => fireEvent.click(confirmOf(dialog)));
}

describe('DeleteAccount', () => {
  beforeEach(() => vi.mocked(deleteAccountAction).mockReset());

  it('lists the organizations that go with the account', async () => {
    const dialog = await renderDialog([SOLO]);

    expect(dialog.textContent).toContain(TO_DELETE);
    expect(
      within(dialog)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['Solo']);
  });

  it('has no list when no organization goes with the account', async () => {
    const dialog = await renderDialog();

    expect(passwordOf(dialog)).toBeDefined();
    expect(dialog.textContent).not.toContain(TO_DELETE);
    expect(within(dialog).queryByRole('list')).toBeNull();
  });

  it('shows the organizations that block it since the page opened, and holds "Excluir conta"', async () => {
    vi.mocked(deleteAccountAction).mockResolvedValue({
      blockingOrganizations: [SOLO],
    });
    const dialog = await renderDialog([SOLO]);

    await confirm(dialog);

    expect(within(dialog).getByRole('alert').textContent).toContain(
      'Você é o único proprietário destas organizações.',
    );
    expect(
      within(dialog).getByRole('link', { name: 'Solo' }).getAttribute('href'),
    ).toBe(`/organizations/${SOLO.id}/danger`);
    expect(dialog.textContent).not.toContain(TO_DELETE);
    expect(passwordOf(dialog)).toBeDefined();
    expect(confirmOf(dialog).disabled).toBe(true);
  });

  it('keeps another refusal in the dialog, open to try again', async () => {
    vi.mocked(deleteAccountAction).mockResolvedValue({
      formError: 'Algo deu errado. Tente de novo.',
    });
    const dialog = await renderDialog();

    await confirm(dialog);

    const alert = within(dialog).getByRole('alert');
    expect(alert.textContent).toContain('Não foi possível excluir a conta');
    expect(alert.textContent).toContain('Algo deu errado. Tente de novo.');
    expect(confirmOf(dialog).disabled).toBe(false);
  });

  it('opens again without the refusal nor the password', async () => {
    vi.mocked(deleteAccountAction).mockResolvedValue({
      passwordError: 'Senha incorreta',
    });
    const first = await renderDialog();
    await confirm(first);
    expect(within(first).getByText('Senha incorreta')).toBeDefined();
    fireEvent.change(passwordOf(first), { target: { value: 'outra-senha' } });
    fireEvent.click(within(first).getByRole('button', { name: 'Voltar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    const dialog = await openDialog();

    expect(passwordOf(dialog).value).toBe('');
    expect(within(dialog).queryByText('Senha incorreta')).toBeNull();
  });
});
