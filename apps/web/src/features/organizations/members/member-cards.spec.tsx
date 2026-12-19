import { render, screen, within } from '@testing-library/react';
import type { Member } from '../organization';
import { MemberCards } from './member-cards';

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
  role: 'member',
  joinedAt: '2026-12-01T12:00:00.000Z',
  photoUrl: null,
};

const itemOf = (email: string) =>
  screen
    .getAllByRole('listitem')
    .find((item) => item.textContent?.includes(email))!;

describe('MemberCards', () => {
  beforeEach(() => {
    render(
      <MemberCards
        members={[ANA, BIA]}
        viewerId={ANA.userId}
        menu={(member) =>
          member === BIA ? <button type="button">Menu</button> : null
        }
      />,
    );
  });

  it('shows each member in two lines: the person and the menu, then the role and the day', () => {
    const [first, second] = itemOf(BIA.email).children;
    expect(first.textContent).toBe('BISem nome bia@example.comMenu');
    expect(second.textContent).toBe('MembroDesde 01/12/2026');
    expect(second.querySelector('[data-slot=badge]')?.textContent).toBe(
      'Membro',
    );
  });

  it('shows the badge "Você" in the item of who sees it, with no menu without one', () => {
    expect(itemOf(ANA.email).textContent).toContain(
      'ASAna Souza ana@example.comVocê',
    );
    expect(
      itemOf(ANA.email).querySelector('[data-slot=badge]')?.textContent,
    ).toBe('Você');
    expect(within(itemOf(ANA.email)).queryByRole('button')).toBeNull();
    expect(within(itemOf(BIA.email)).queryByText('Você')).toBeNull();
  });
});
