import { render, screen } from '@testing-library/react';
import type { Organization } from '../organization';
import { LeaveOrganization } from './leave-organization';

vi.mock('./actions', () => ({ leaveOrganizationAction: vi.fn() }));

const ACME: Organization = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
  role: 'member',
  memberCount: 1,
  ownerCount: 1,
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
};
const PAGE = `/organizations/${ACME.id}/danger`;
const MEMBERS = '0198c0de-0000-7000-8000-000000000002';
const INVITATIONS = '0198c0de-0000-7000-8000-000000000003';

async function renderWith(query: Record<string, string>) {
  render(
    await LeaveOrganization({
      organization: ACME,
      searchParams: Promise.resolve(query),
    }),
  );
}

const hrefOf = (name: string) =>
  screen.getByRole('link', { name }).getAttribute('href');

describe('LeaveOrganization', () => {
  it('links to the confirmation, in its section', async () => {
    await renderWith({});

    expect(
      screen.getByRole('region', { name: 'Sair da organização' }),
    ).toBeTruthy();
    expect(hrefOf('Sair da organização')).toBe(`${PAGE}?leave=1`);
  });

  it('keeps the cursors of the page in the link', async () => {
    await renderWith({
      membersCursor: MEMBERS,
      invitationsCursor: INVITATIONS,
    });

    expect(hrefOf('Sair da organização')).toBe(
      `${PAGE}?leave=1&membersCursor=${MEMBERS}&invitationsCursor=${INVITATIONS}`,
    );
  });

  it('asks with the name of the organization, from the API', async () => {
    await renderWith({ leave: '1' });

    expect(screen.getByText('Sair da Acme?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sair' })).toBeTruthy();
    expect(hrefOf('Voltar')).toBe(PAGE);
  });

  it('goes back keeping the cursors of the page', async () => {
    await renderWith({ leave: '1', membersCursor: MEMBERS });

    expect(hrefOf('Voltar')).toBe(`${PAGE}?membersCursor=${MEMBERS}`);
  });
});
