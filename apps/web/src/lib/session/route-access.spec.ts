import { decideRouteAccess, type RouteAccessInput } from './route-access';

const request = (input: Partial<RouteAccessInput>): RouteAccessInput => ({
  method: 'GET',
  pathname: '/health',
  search: '',
  session: 'none',
  ...input,
});

describe('decideRouteAccess', () => {
  describe('without a session', () => {
    it.each([
      '/health',
      '/login',
      '/register',
      '/register/invitation',
      '/session/end',
      '/verify-email',
      '/forgot-password',
      '/reset-password',
      '/accept-invitation',
    ])('lets %s through', (pathname) => {
      expect(decideRouteAccess(request({ pathname }))).toEqual({
        clearCookie: false,
      });
    });

    it.each(['/verify-email', '/reset-password', '/accept-invitation'])(
      'lets the link of an email through, with its token: %s',
      (pathname) => {
        expect(
          decideRouteAccess(request({ pathname, search: '?token=abc' })),
        ).toEqual({ clearCookie: false });
      },
    );

    it('sends the home to the login, which comes back to it', () => {
      expect(decideRouteAccess(request({ pathname: '/' }))).toEqual({
        redirectTo: '/login?next=%2F',
        clearCookie: false,
      });
    });

    it('sends a closed route to the login, which comes back to it', () => {
      expect(decideRouteAccess(request({ pathname: '/account' }))).toEqual({
        redirectTo: '/login?next=%2Faccount',
        clearCookie: false,
      });
    });

    it('keeps the query string of the closed route in next', () => {
      expect(
        decideRouteAccess(request({ pathname: '/tasks', search: '?page=2' })),
      ).toEqual({
        redirectTo: '/login?next=%2Ftasks%3Fpage%3D2',
        clearCookie: false,
      });
    });

    it.each([
      '/health/deep',
      '/login/other',
      '/verify-email/other',
      '/unknown',
    ])('closes %s: only the listed paths are public', (pathname) => {
      expect(decideRouteAccess(request({ pathname })).redirectTo).toBe(
        `/login?next=${encodeURIComponent(pathname)}`,
      );
    });

    it('closes the Server Action of a closed route too', () => {
      expect(
        decideRouteAccess(request({ method: 'POST', pathname: '/account' }))
          .redirectTo,
      ).toBe('/login?next=%2Faccount');
    });
  });

  describe('with a session', () => {
    it.each([
      '/',
      '/health',
      '/account',
      '/verify-email',
      '/forgot-password',
      '/reset-password',
      '/unknown',
    ])('lets %s through', (pathname) => {
      expect(
        decideRouteAccess(request({ pathname, session: 'valid' })),
      ).toEqual({ clearCookie: false });
    });

    it.each(['/login', '/register', '/register/invitation'])(
      'sends %s to the account',
      (pathname) => {
        expect(
          decideRouteAccess(request({ pathname, session: 'valid' })),
        ).toEqual({ redirectTo: '/account', clearCookie: false });
      },
    );

    it('sends the login to its next, a path of the web', () => {
      expect(
        decideRouteAccess(
          request({
            pathname: '/login',
            search: '?next=%2Ftasks%3Fpage%3D2',
            session: 'valid',
          }),
        ),
      ).toEqual({ redirectTo: '/tasks?page=2', clearCookie: false });
      expect(
        decideRouteAccess(
          request({
            pathname: '/login',
            search: '?next=https%3A%2F%2Fevil.example.com',
            session: 'valid',
          }),
        ),
      ).toEqual({ redirectTo: '/account', clearCookie: false });
    });

    it.each(['/login', '/register'])(
      'lets the POST of the form of %s reach its Server Action',
      (pathname) => {
        expect(
          decideRouteAccess(
            request({ method: 'POST', pathname, session: 'valid' }),
          ),
        ).toEqual({ clearCookie: false });
      },
    );
  });

  describe('with a cookie that is not the token of a session', () => {
    it('drops the cookie and sends a closed route to the login', () => {
      expect(
        decideRouteAccess(
          request({ pathname: '/account', session: 'invalid' }),
        ),
      ).toEqual({ redirectTo: '/login?next=%2Faccount', clearCookie: true });
    });

    it.each(['/health', '/login'])(
      'drops the cookie and lets %s through',
      (pathname) => {
        expect(
          decideRouteAccess(request({ pathname, session: 'invalid' })),
        ).toEqual({ clearCookie: true });
      },
    );
  });
});
