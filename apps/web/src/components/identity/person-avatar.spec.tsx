import { render } from '@testing-library/react';
import { PersonAvatar } from './person-avatar';

const ANA = { email: 'ana@example.com', name: 'Ana Souza' };
const PHOTO = 'http://127.0.0.1:4925/__images/ana.webp';

describe('PersonAvatar', () => {
  it.each([
    ['without a photo', undefined],
    ['with a null photo', null],
  ])('shows, %s, only the initials, and no image', (_, photoUrl) => {
    const { container } = render(
      <PersonAvatar person={{ ...ANA, photoUrl }} />,
    );

    const avatar = container.firstElementChild!;
    expect(avatar.textContent).toBe('AS');
    expect(avatar.querySelector('img')).toBeNull();
  });

  it('keeps the initials while the photo loads, as when it fails', () => {
    // jsdom never loads an image: the photo stays loading.
    const { container } = render(
      <PersonAvatar person={{ ...ANA, photoUrl: PHOTO }} />,
    );

    const avatar = container.firstElementChild!;
    expect(avatar.textContent).toBe('AS');
    expect(avatar.querySelector('img')).toBeNull();
  });

  it('stays hidden from assistive technology, with a photo too', () => {
    const { container } = render(
      <PersonAvatar person={{ ...ANA, photoUrl: PHOTO }} size="lg" />,
    );

    const avatar = container.firstElementChild!;
    expect(avatar.getAttribute('aria-hidden')).toBe('true');
    expect(avatar.getAttribute('data-size')).toBe('lg');
  });
});
