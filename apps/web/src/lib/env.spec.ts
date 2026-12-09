import { parseEnv } from './env';

const valid = { API_URL: 'http://localhost:4000' };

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
});
