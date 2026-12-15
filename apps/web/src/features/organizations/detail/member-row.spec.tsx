import { render, screen } from '@testing-library/react';
import type { Member, Organization } from '../organization';
import { MemberRow } from './member-row';

const VIEWER: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'owner',
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};

const BIA: Member = {
  userId: '0198c0de-0000-7000-8000-000000000002',
  email: 'bia@example.com',
  role: 'admin',
  joinedAt: '2026-12-01T12:00:00.000Z',
};

const renderRow = (member: Partial<Member> = {}, children?: React.ReactNode) =>
  render(
    <ul>
      <MemberRow member={{ ...BIA, ...member }} viewer={VIEWER}>
        {children}
      </MemberRow>
    </ul>,
  );

describe('MemberRow', () => {
  it('shows the email, the role and the day the member joined', () => {
    renderRow();

    const row = screen.getByRole('listitem');
    expect(row.textContent).toContain('bia@example.com');
    expect(row.textContent).toContain('administrador');
    expect(row.textContent).toContain('01/12/2026');
  });

  it('tells the day in the time zone of Brazil', () => {
    renderRow({ joinedAt: '2026-12-02T02:00:00.000Z' });

    expect(screen.getByRole('listitem').textContent).toContain('01/12/2026');
  });

  it('shows the actions it is given', () => {
    renderRow({}, <button type="button">Remover</button>);

    expect(screen.getByRole('button', { name: 'Remover' })).toBeDefined();
  });
});
