import { render, screen } from '@testing-library/react';
import type { Organization } from '../organization';
import { OrganizationGeneral } from './organization-general';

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

const nameForm = <form aria-label="Renomear" />;

describe('OrganizationGeneral', () => {
  it('CA-14: shows a member the name as text, and when it was created', () => {
    render(
      <OrganizationGeneral
        organization={ACME}
        logo={null}
        nameForm={nameForm}
      />,
    );

    expect(screen.getByText('Acme', { exact: true })).toBeDefined();
    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.getByText('Criada em 01/12/2026')).toBeDefined();
  });

  it.each(['owner', 'admin'] as const)(
    'gives an %s the form of the name, and when it was created',
    (role) => {
      render(
        <OrganizationGeneral
          organization={{ ...ACME, role }}
          logo={null}
          nameForm={nameForm}
        />,
      );

      expect(screen.getByRole('form', { name: 'Renomear' })).toBeDefined();
      expect(screen.queryByText('Acme', { exact: true })).toBeNull();
      expect(screen.getByText('Criada em 01/12/2026')).toBeDefined();
    },
  );
});
