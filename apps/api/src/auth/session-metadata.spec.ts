import { sessionMetadata } from './session-metadata.js';

describe('sessionMetadata', () => {
  it('keeps the user agent and the IP of the request', () => {
    expect(
      sessionMetadata({
        headers: { 'user-agent': 'Mozilla/5.0', cookie: 'secret' },
        ip: '203.0.113.7',
      }),
    ).toEqual({ userAgent: 'Mozilla/5.0', ip: '203.0.113.7' });
  });

  it('cuts the user agent at 512 characters', () => {
    const { userAgent } = sessionMetadata({
      headers: { 'user-agent': 'a'.repeat(600) },
    });

    expect(userAgent).toBe('a'.repeat(512));
  });

  it('leaves out what the request lacks', () => {
    expect(sessionMetadata({ headers: {}, ip: '203.0.113.7' })).toEqual({
      ip: '203.0.113.7',
    });
    expect(
      sessionMetadata({ headers: { 'user-agent': 'Mozilla/5.0' } }),
    ).toEqual({ userAgent: 'Mozilla/5.0' });
    expect(sessionMetadata({ headers: {} })).toEqual({});
  });
});
