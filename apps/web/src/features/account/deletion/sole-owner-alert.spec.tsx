import { render, screen } from '@testing-library/react';
import { SoleOwnerAlert } from './sole-owner-alert';

const ACME = { id: '0198c0de-0000-7000-8000-000000000010', name: 'Acme' };
const BETA = { id: '0198c0de-0000-7000-8000-000000000011', name: 'Beta' };

describe('SoleOwnerAlert', () => {
  it('tells why the account cannot be deleted', () => {
    render(<SoleOwnerAlert organizations={[ACME]} />);

    expect(screen.getByRole('alert').textContent).toContain(
      'Você é o único proprietário destas organizações. Transfira a propriedade ou exclua cada uma antes de excluir a sua conta.',
    );
  });

  it('links each organization to its Danger zone', () => {
    render(<SoleOwnerAlert organizations={[ACME, BETA]} />);

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Acme', 'Beta']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/organizations/${ACME.id}/danger`,
      `/organizations/${BETA.id}/danger`,
    ]);
  });
});
