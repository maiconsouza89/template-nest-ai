import { loginPath, refreshPath, safeNext } from './safe-next';

describe('refreshPath', () => {
  it('carries the path and the query string to come back to', () => {
    expect(refreshPath('/tasks?page=2')).toBe(
      '/session/refresh?next=%2Ftasks%3Fpage%3D2',
    );
  });
});

describe('loginPath', () => {
  it('encodes where the login comes back to', () => {
    expect(loginPath('/tasks?page=2')).toBe('/login?next=%2Ftasks%3Fpage%3D2');
  });

  it('marks a login the API asked for', () => {
    expect(loginPath('/account', { reauth: true })).toBe(
      '/login?next=%2Faccount&reauth=1',
    );
  });

  it('fills the email of the login', () => {
    expect(
      loginPath('/accept-invitation?token=a', { email: 'bia@example.com' }),
    ).toBe(
      '/login?next=%2Faccept-invitation%3Ftoken%3Da&email=bia%40example.com',
    );
  });
});

describe('safeNext', () => {
  it.each(['/account', '/', '/tasks?page=2', '/a/b#c'])(
    'accepts the internal path %s',
    (next) => {
      expect(safeNext(next)).toBe(next);
    },
  );

  it.each([
    ['another site without a protocol', '//evil.example.com'],
    ['another site', 'https://evil.example.com'],
    ['a backslash after the slash', '/\\evil.example.com'],
    ['a backslash further on', '/a\\b'],
    ['a tab between two slashes', '/\t/evil.example.com'],
    ['a line break between two slashes', '/\n/evil.example.com'],
    ['a control character', '/a\u0000b'],
    ['a dot segment before two slashes', '/.//evil.example.com'],
    ['two dots before two slashes', '/..//evil.example.com'],
    ['a path that collapses into two slashes', '/a/..//evil.example.com'],
    ['an encoded dot segment before two slashes', '/%2e//evil.example.com'],
    ['a relative path', 'account'],
    ['an empty value', ''],
    ['a missing value', undefined],
    ['a value that is not text', ['/account']],
  ])('turns %s into /account', (_case, next) => {
    expect(safeNext(next)).toBe('/account');
  });
});
