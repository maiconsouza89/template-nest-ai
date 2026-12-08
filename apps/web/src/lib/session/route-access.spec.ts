import { decideRouteAccess, type RouteAccessInput } from './route-access';

const request = (input: Partial<RouteAccessInput>): RouteAccessInput => ({
  method: 'GET',
  pathname: '/',
  search: '',
  session: 'none',
  ...input,
});

describe('decideRouteAccess', () => {
  describe('without a session', () => {
    it.each(['/', '/health', '/login', '/session/refresh'])(
      'lets %s through',
      (pathname) => {
        expect(decideRouteAccess(request({ pathname }))).toEqual({
          clearCookie: false,
        });
      },
    );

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

    it.each(['/health/deep', '/login/other', '/unknown'])(
      'closes %s: only the listed paths are public',
      (pathname) => {
        expect(decideRouteAccess(request({ pathname })).redirectTo).toBe(
          `/login?next=${encodeURIComponent(pathname)}`,
        );
      },
    );

    it('closes the Server Action of a closed route too', () => {
      expect(
        decideRouteAccess(request({ method: 'POST', pathname: '/account' }))
          .redirectTo,
      ).toBe('/login?next=%2Faccount');
    });
  });

  describe('with a session', () => {
    it.each(['/', '/health', '/account', '/unknown'])(
      'lets %s through',
      (pathname) => {
        expect(
          decideRouteAccess(request({ pathname, session: 'valid' })),
        ).toEqual({ clearCookie: false });
      },
    );

    it('sends the login page to the account', () => {
      expect(
        decideRouteAccess(request({ pathname: '/login', session: 'valid' })),
      ).toEqual({ redirectTo: '/account', clearCookie: false });
    });

    it('shows the login when the API refused the session', () => {
      expect(
        decideRouteAccess(
          request({
            pathname: '/login',
            search: '?next=%2Faccount&reauth=1',
            session: 'valid',
          }),
        ),
      ).toEqual({ clearCookie: false });
    });

    it('lets the POST of the login form reach its Server Action', () => {
      expect(
        decideRouteAccess(
          request({ method: 'POST', pathname: '/login', session: 'valid' }),
        ),
      ).toEqual({ clearCookie: false });
    });
  });

  describe('with a cookie that does not decrypt or has expired', () => {
    it('drops the cookie and sends a closed route to the login', () => {
      expect(
        decideRouteAccess(
          request({ pathname: '/account', session: 'invalid' }),
        ),
      ).toEqual({ redirectTo: '/login?next=%2Faccount', clearCookie: true });
    });

    it.each(['/', '/login'])(
      'drops the cookie and lets %s through',
      (pathname) => {
        expect(
          decideRouteAccess(request({ pathname, session: 'invalid' })),
        ).toEqual({ clearCookie: true });
      },
    );
  });
});
