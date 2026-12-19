import { render, screen, within } from '@testing-library/react';
import type { Member } from '../organization';
import { MemberTable } from './member-table';

const ANA: Member = {
  userId: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
  name: 'Ana Souza',
  role: 'owner',
  joinedAt: '2026-12-01T12:00:00.000Z',
  photoUrl: null,
};
const BIA: Member = {
  userId: '0198c0de-0000-7000-8000-000000000002',
  email: 'bia@example.com',
  name: null,
  role: 'admin',
  // The 1st in Brazil, the 2nd in UTC.
  joinedAt: '2026-12-02T02:00:00.000Z',
  photoUrl: null,
};

const rowOf = (email: string) =>
  screen.getAllByRole('row').find((row) => row.textContent?.includes(email))!;

describe('MemberTable', () => {
  beforeEach(() => {
    render(
      <MemberTable
        members={[ANA, BIA]}
        viewerId={ANA.userId}
        // Only bia has a menu.
        menu={(member) =>
          member === BIA ? <button type="button">Menu</button> : null
        }
      />,
    );
  });

  it('has the columns of the member, the role, the day and the actions, the last for screen readers', () => {
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((cell) => cell.textContent)).toEqual([
      'Membro',
      'Papel',
      'Desde',
      'Ações',
    ]);
    expect(headers[3].querySelector('.sr-only')?.textContent).toBe('Ações');
  });

  it('CA-14: shows the badge "Você" by the person of who sees it, out of the name and the email', () => {
    const cells = within(rowOf(ANA.email)).getAllByRole('cell');
    expect(cells[0].textContent).toBe('ASAna Souza ana@example.comVocê');
    const badge = cells[0].querySelector('[data-slot=badge]');
    expect(badge?.textContent).toBe('Você');
    expect(screen.getByText('ana@example.com').textContent).toBe(
      'ana@example.com',
    );
    expect(screen.queryByText('(você)')).toBeNull();
    expect(within(rowOf(BIA.email)).queryByText('Você')).toBeNull();
  });

  it('shows a member without a name as "Sem nome", with the email', () => {
    const [bia] = within(rowOf(BIA.email)).getAllByRole('cell');
    expect(bia.textContent).toBe('BISem nome bia@example.com');
  });

  it('shows the role in a badge and the day in Brazil', () => {
    const cells = within(rowOf(BIA.email)).getAllByRole('cell');
    expect(cells[1].textContent).toBe('Administrador');
    expect(cells[1].querySelector('[data-slot=badge]')).not.toBeNull();
    expect(cells[2].textContent).toBe('01/12/2026');
    expect(within(rowOf(ANA.email)).getAllByRole('cell')[1].textContent).toBe(
      'Proprietário',
    );
  });

  it('puts the menu in the row, and none in a row without it', () => {
    expect(within(rowOf(BIA.email)).getByRole('button')).toBeDefined();
    expect(within(rowOf(ANA.email)).queryByRole('button')).toBeNull();
  });
});
