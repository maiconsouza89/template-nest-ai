import { render, screen, within } from '@testing-library/react';
import type { Invitation } from '../organization';
import { InvitationTable } from './invitation-table';

// The invitation of the scenario: it expires on the 22nd in Brazil.
const EVA: Invitation = {
  id: '0198c0de-0000-7000-9000-000000000001',
  email: 'eva@example.com',
  role: 'member',
  invitedBy: {
    id: '0198c0de-0000-7000-8000-000000000001',
    email: 'ana@example.com',
    name: null,
    photoUrl: null,
  },
  expiresAt: '2026-12-22T12:00:00.000Z',
};
const FELIPE: Invitation = {
  ...EVA,
  id: '0198c0de-0000-7000-9000-000000000002',
  email: 'felipe@example.com',
  role: 'admin',
  invitedBy: {
    id: '0198c0de-0000-7000-8000-000000000002',
    email: 'bia@example.com',
    name: 'Bia Lima',
    photoUrl: null,
  },
};

const rowOf = (email: string) =>
  screen.getAllByRole('row').find((row) => row.textContent?.includes(email))!;

describe('InvitationTable', () => {
  beforeEach(() => {
    render(
      <InvitationTable
        invitations={[EVA, FELIPE]}
        // Only eva has a menu.
        menu={(invitation) =>
          invitation === EVA ? <button type="button">Menu</button> : null
        }
      />,
    );
  });

  it('has the columns of the invitation and the actions, the last for screen readers', () => {
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((cell) => cell.textContent)).toEqual([
      'Email',
      'Papel',
      'Convidado por',
      'Vence em',
      'Ações',
    ]);
    expect(headers[4].querySelector('.sr-only')?.textContent).toBe('Ações');
  });

  it('CA-23: shows the email, the role in a badge, who invited and the day it expires', () => {
    const cells = within(rowOf(EVA.email)).getAllByRole('cell');
    expect(cells[0].textContent).toBe('eva@example.com');
    expect(cells[1].textContent).toBe('Membro');
    expect(cells[1].querySelector('[data-slot=badge]')).not.toBeNull();
    expect(cells[2].textContent).toBe('ANSem nome ana@example.com');
    expect(cells[3].textContent).toBe('22/12/2026');
    const felipe = within(rowOf(FELIPE.email)).getAllByRole('cell');
    expect(felipe[1].textContent).toBe('Administrador');
    expect(felipe[2].textContent).toBe('BLBia Lima bia@example.com');
  });

  it('puts the menu in the row, and none in a row without it', () => {
    expect(within(rowOf(EVA.email)).getByRole('button')).toBeDefined();
    expect(within(rowOf(FELIPE.email)).queryByRole('button')).toBeNull();
  });
});

describe('InvitationTable, with the invitation of an account deleted since', () => {
  it('shows the account that invited and was deleted', () => {
    render(
      <InvitationTable
        invitations={[{ ...EVA, invitedBy: null }]}
        menu={() => null}
      />,
    );

    const cells = within(rowOf(EVA.email)).getAllByRole('cell');
    expect(cells[2].textContent).toBe('Conta excluída');
  });
});
