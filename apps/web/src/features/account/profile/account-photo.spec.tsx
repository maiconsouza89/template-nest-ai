import { fireEvent, render, screen } from '@testing-library/react';
import type { CurrentUser } from '@/lib/session/current-user';
import { AccountPhoto } from './account-photo';

vi.mock('./actions', () => ({
  uploadPhotoAction: vi.fn(async () => ({})),
  removePhotoAction: vi.fn(async () => ({})),
}));

const ANA: CurrentUser = {
  id: '0198c0de-0000-7000-8000-000000000001',
  email: 'ana@example.com',
  name: 'Ana Souza',
  emailVerified: true,
  role: 'user',
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  photoUrl: null,
};
const NOTE = 'JPEG, PNG ou WebP, até 10 MB.';

const button = (name: string) => screen.queryByRole('button', { name });

describe('AccountPhoto', () => {
  it('has "Enviar foto", described by the note, without a photo', () => {
    render(<AccountPhoto user={ANA} />);

    expect(button('Enviar foto')?.getAttribute('aria-describedby')).toBe(
      screen.getByText(NOTE).id,
    );
    expect(button('Alterar foto')).toBeNull();
  });

  it('CA-32: with a photo, "Alterar foto", described by the note, opens "Trocar foto" and "Remover"', async () => {
    render(
      <AccountPhoto user={{ ...ANA, photoUrl: 'http://bucket/ana.webp' }} />,
    );
    expect(button('Alterar foto')?.getAttribute('aria-describedby')).toBe(
      screen.getByText(NOTE).id,
    );
    expect(button('Enviar foto')).toBeNull();

    fireEvent.click(button('Alterar foto')!);

    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'Trocar foto',
      'Remover',
    ]);
  });

  it('CA-37: an account without its email verified sees the initials and the notice, and no button', () => {
    render(<AccountPhoto user={{ ...ANA, emailVerified: false }} />);

    expect(screen.getByText('AS')).toBeDefined();
    expect(
      screen.getByText('Verifique o seu email para enviar uma foto'),
    ).toBeDefined();
    expect(screen.queryAllByRole('button')).toEqual([]);
  });
});
