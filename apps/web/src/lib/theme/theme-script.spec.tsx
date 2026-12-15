import { act, render } from '@testing-library/react';
import { ThemeScript } from './theme-script';

const html = () => document.documentElement;

// What the browser fires in this tab when another one changes the key.
const storageEvent = (key: string | null) =>
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key }));
  });

describe('ThemeScript', () => {
  beforeEach(() => {
    localStorage.clear();
    html().className = '';
  });

  it('puts back the class of the stored choice', () => {
    localStorage.setItem('theme', 'dark');

    render(<ThemeScript />);

    expect(html().classList.contains('dark')).toBe(true);
  });

  it('follows a choice made in another tab', () => {
    render(<ThemeScript />);

    localStorage.setItem('theme', 'light');
    storageEvent('theme');
    expect(html().classList.contains('light')).toBe(true);

    localStorage.removeItem('theme');
    storageEvent('theme');
    expect([...html().classList]).toEqual([]);
  });

  it('ignores the other keys', () => {
    render(<ThemeScript />);

    localStorage.setItem('theme', 'dark');
    storageEvent('other');

    expect(html().classList.contains('dark')).toBe(false);
  });

  it('stops following once unmounted', () => {
    const { unmount } = render(<ThemeScript />);
    unmount();

    localStorage.setItem('theme', 'dark');
    storageEvent('theme');

    expect(html().classList.contains('dark')).toBe(false);
  });
});
