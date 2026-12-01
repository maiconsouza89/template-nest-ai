import { envSchema, validateEnv } from './env.schema.js';

// The variables with no default.
const required = { DATABASE_URL: 'postgres://app:app@localhost:5432/app' };

describe('envSchema', () => {
  it('applies the defaults when only the required variables are set', () => {
    expect(envSchema.parse(required)).toEqual({
      ...required,
      NODE_ENV: 'development',
      PORT: 3000,
    });
  });

  it('coerces PORT to a number', () => {
    expect(envSchema.parse({ ...required, PORT: '8080' }).PORT).toBe(8080);
  });

  it('accepts the postgresql:// scheme in DATABASE_URL', () => {
    const url = 'postgresql://app:app@db.internal/app?sslmode=require';
    expect(envSchema.parse({ DATABASE_URL: url }).DATABASE_URL).toBe(url);
  });

  it.each([
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['NODE_ENV', { NODE_ENV: 'staging' }],
    ['DATABASE_URL', { DATABASE_URL: undefined }],
    ['DATABASE_URL', { DATABASE_URL: 'localhost:5432/app' }],
    ['DATABASE_URL', { DATABASE_URL: 'mysql://app:app@localhost/app' }],
    ['DATABASE_URL', { DATABASE_URL: 'postgres:app:app@localhost:5432/app' }],
  ])('rejects an invalid %s', (variable, overrides) => {
    const result = envSchema.safeParse({ ...required, ...overrides });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([variable]);
  });
});

describe('validateEnv', () => {
  it('treats an empty variable as not set', () => {
    expect(() =>
      validateEnv({ ...required, PORT: '', NODE_ENV: '' }),
    ).not.toThrow();
  });

  it('rejects a required variable that is set but empty', () => {
    expect(() => validateEnv({ DATABASE_URL: '' })).toThrow(/DATABASE_URL: /);
  });

  it('names every invalid variable', () => {
    expect(() => validateEnv({ PORT: 'abc', NODE_ENV: 'staging' })).toThrow(
      /NODE_ENV: .*\nPORT: .*\nDATABASE_URL: /,
    );
  });
});
