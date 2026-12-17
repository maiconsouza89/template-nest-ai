import { render, screen, within } from '@testing-library/react';
import type { Invitation } from '../organization';
import { InvitationCards } from './invitation-cards';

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

const itemOf = (email: string) =>
  screen
    .getAllByRole('listitem')
    .find((item) => item.textContent?.includes(email))!;

describe('InvitationCards', () => {
  beforeEach(() => {
    render(
      <InvitationCards
        invitations={[EVA, FELIPE]}
        menu={(invitation) =>
          invitation === EVA ? <button type="button">Menu</button> : null
        }
      />,
    );
  });

  it('CA-23: shows each invitation in three lines: the email and the menu, the role and the day, who invited', () => {
    const [first, second, third] = itemOf(EVA.email).children;
    expect(first.textContent).toBe('eva@example.comMenu');
    expect(second.textContent).toBe('MembroVence em 22/12/2026');
    expect(second.querySelector('[data-slot=badge]')?.textContent).toBe(
      'Membro',
    );
    expect(third.textContent).toBe('Convidado porANSem nome ana@example.com');
  });

  it('shows who invited by the name, with the email below it', () => {
    const [, , third] = itemOf(FELIPE.email).children;
    expect(third.textContent).toBe('Convidado porBLBia Lima bia@example.com');
  });

  it('has no menu in an item without it', () => {
    expect(within(itemOf(FELIPE.email)).queryByRole('button')).toBeNull();
  });
});
