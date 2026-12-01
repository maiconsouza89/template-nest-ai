import { rateLimitTracker } from './rate-limit.js';

describe('rateLimitTracker', () => {
  it('counts a signed-in user by id, whatever the address', () => {
    expect(rateLimitTracker({ user: { id: 'u1' }, ip: '203.0.113.7' })).toBe(
      'user:u1',
    );
  });

  it.each([undefined, null, {}])(
    'counts a request with the user %o by address',
    (user) => {
      expect(rateLimitTracker({ user, ip: '203.0.113.7' })).toBe(
        'ip:203.0.113.7',
      );
    },
  );

  it('counts the IPv6 addresses of one /64 subnet together', () => {
    const first = rateLimitTracker({ ip: '2001:db8:1:2:aaaa::1' });
    const second = rateLimitTracker({ ip: '2001:db8:1:2:bbbb::2' });
    const other = rateLimitTracker({ ip: '2001:db8:1:3::1' });

    expect(first).toBe(second);
    expect(first).not.toBe(other);
  });
});
