import { parseEnv } from './env';

// The base64 of 32 bytes, as `openssl rand -base64 32` writes it.
const SESSION_SECRET = Buffer.alloc(32, 7).toString('base64');
const valid = { API_URL: 'http://localhost:4000', SESSION_SECRET };

describe('parseEnv', () => {
  it.each([
    'http://localhost:4000',
    'http://api:4000',
    'https://api.example.com',
  ])('accepts %s as API_URL', (url) => {
    expect(parseEnv({ ...valid, API_URL: url })).toEqual({
      ...valid,
      API_URL: url,
    });
  });

  it.each([
    ['a missing variable', undefined],
    ['an empty variable', ''],
    ['another protocol', 'ftp://x'],
    ['loose text', 'localhost'],
  ])('refuses %s, naming API_URL', (_case, url) => {
    expect(() => parseEnv({ ...valid, API_URL: url })).toThrow(
      /^Config validation error:\nAPI_URL: /,
    );
  });

  it.each([
    ['a missing variable', undefined],
    ['an empty variable', ''],
    ['16 bytes', Buffer.alloc(16, 7).toString('base64')],
    ['33 bytes', Buffer.alloc(33, 7).toString('base64')],
    ['text that is not base64', 'not base64, but 32 characters !!'],
  ])('refuses %s, naming SESSION_SECRET', (_case, secret) => {
    expect(() => parseEnv({ ...valid, SESSION_SECRET: secret })).toThrow(
      /^Config validation error:\nSESSION_SECRET: /,
    );
  });
});
