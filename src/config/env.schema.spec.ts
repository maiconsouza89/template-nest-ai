import { envSchema, validateEnv } from './env.schema.js';

// The variables with no default.
const required = {
  DATABASE_URL: 'postgres://app:app@localhost:5432/app',
  SMTP_URL: 'smtp://localhost:1025',
  MAIL_FROM: 'App <no-reply@example.com>',
  JWT_SECRET: 'a'.repeat(32),
  EMAIL_VERIFICATION_URL: 'https://app.example.com/verify-email',
  PASSWORD_RESET_URL: 'https://app.example.com/reset-password',
};

describe('envSchema', () => {
  it('applies the defaults when only the required variables are set', () => {
    expect(envSchema.parse(required)).toEqual({
      ...required,
      NODE_ENV: 'development',
      PORT: 3000,
      ACCESS_TOKEN_TTL: '15m',
      REFRESH_TOKEN_TTL: '30d',
      CORS_ORIGINS: [],
      TRUST_PROXY: false,
      KEEP_ALIVE_TIMEOUT_MS: 65_000,
    });
  });

  it('splits CORS_ORIGINS into a list', () => {
    const env = {
      ...required,
      CORS_ORIGINS: 'https://app.example.com, http://localhost:5173',
    };
    expect(envSchema.parse(env).CORS_ORIGINS).toEqual([
      'https://app.example.com',
      'http://localhost:5173',
    ]);
  });

  it.each([
    ['true', true],
    ['false', false],
    ['loopback', ['loopback']],
    ['10.0.0.0/8, ::1, 192.168.0.1', ['10.0.0.0/8', '::1', '192.168.0.1']],
  ])('reads TRUST_PROXY=%s', (value, expected) => {
    expect(
      envSchema.parse({ ...required, TRUST_PROXY: value }).TRUST_PROXY,
    ).toEqual(expected);
  });

  it('measures JWT_SECRET in bytes, not characters', () => {
    // 16 characters of 2 bytes each.
    const secret = 'é'.repeat(16);
    expect(
      envSchema.parse({ ...required, JWT_SECRET: secret }).JWT_SECRET,
    ).toBe(secret);
  });

  it.each(['30s', '15m', '1h', '7d'])('reads ACCESS_TOKEN_TTL=%s', (ttl) => {
    expect(
      envSchema.parse({ ...required, ACCESS_TOKEN_TTL: ttl }).ACCESS_TOKEN_TTL,
    ).toBe(ttl);
  });

  it.each(['12h', '7d', '90d'])('reads REFRESH_TOKEN_TTL=%s', (ttl) => {
    expect(
      envSchema.parse({ ...required, REFRESH_TOKEN_TTL: ttl })
        .REFRESH_TOKEN_TTL,
    ).toBe(ttl);
  });

  it('coerces PORT to a number', () => {
    expect(envSchema.parse({ ...required, PORT: '8080' }).PORT).toBe(8080);
  });

  it('accepts the smtps:// scheme with credentials in SMTP_URL', () => {
    const url = 'smtps://user:p%40ss@smtp.example.com:465';
    expect(envSchema.parse({ ...required, SMTP_URL: url }).SMTP_URL).toBe(url);
  });

  it('accepts the postgresql:// scheme in DATABASE_URL', () => {
    const url = 'postgresql://app:app@db.internal/app?sslmode=require';
    expect(
      envSchema.parse({ ...required, DATABASE_URL: url }).DATABASE_URL,
    ).toBe(url);
  });

  it.each([
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['NODE_ENV', { NODE_ENV: 'staging' }],
    ['DATABASE_URL', { DATABASE_URL: undefined }],
    ['DATABASE_URL', { DATABASE_URL: 'localhost:5432/app' }],
    ['DATABASE_URL', { DATABASE_URL: 'mysql://app:app@localhost/app' }],
    ['DATABASE_URL', { DATABASE_URL: 'postgres:app:app@localhost:5432/app' }],
    ['SMTP_URL', { SMTP_URL: undefined }],
    ['SMTP_URL', { SMTP_URL: 'http://localhost:1025' }],
    ['SMTP_URL', { SMTP_URL: 'smtp:localhost:1025' }],
    ['MAIL_FROM', { MAIL_FROM: undefined }],
    ['JWT_SECRET', { JWT_SECRET: undefined }],
    ['PASSWORD_RESET_URL', { PASSWORD_RESET_URL: undefined }],
    ['PASSWORD_RESET_URL', { PASSWORD_RESET_URL: 'app.example.com' }],
    ['EMAIL_VERIFICATION_URL', { EMAIL_VERIFICATION_URL: undefined }],
    ['EMAIL_VERIFICATION_URL', { EMAIL_VERIFICATION_URL: 'app.example.com' }],
    ['EMAIL_VERIFICATION_URL', { EMAIL_VERIFICATION_URL: 'ftp://example.com' }],
    ['JWT_SECRET', { JWT_SECRET: 'a'.repeat(31) }],
    ['ACCESS_TOKEN_TTL', { ACCESS_TOKEN_TTL: '15' }],
    ['ACCESS_TOKEN_TTL', { ACCESS_TOKEN_TTL: '15 minutes' }],
    ['ACCESS_TOKEN_TTL', { ACCESS_TOKEN_TTL: '0m' }],
    ['ACCESS_TOKEN_TTL', { ACCESS_TOKEN_TTL: '500ms' }],
    ['ACCESS_TOKEN_TTL', { ACCESS_TOKEN_TTL: '53000d' }],
    ['REFRESH_TOKEN_TTL', { REFRESH_TOKEN_TTL: '30' }],
    ['REFRESH_TOKEN_TTL', { REFRESH_TOKEN_TTL: '1 month' }],
    ['REFRESH_TOKEN_TTL', { REFRESH_TOKEN_TTL: '91d' }],
    ['REFRESH_TOKEN_TTL', { REFRESH_TOKEN_TTL: '2161h' }],
    ['CORS_ORIGINS', { CORS_ORIGINS: '*' }],
    ['CORS_ORIGINS', { CORS_ORIGINS: 'https://*.example.com' }],
    ['CORS_ORIGINS', { CORS_ORIGINS: 'app.example.com' }],
    ['CORS_ORIGINS', { CORS_ORIGINS: 'https://app.example.com/' }],
    ['CORS_ORIGINS', { CORS_ORIGINS: 'https://app.example.com,nope' }],
    ['OPENAPI_ENABLED', { OPENAPI_ENABLED: 'maybe' }],
    ['OPENAPI_ENABLED', { OPENAPI_ENABLED: '1' }],
    ['TRUST_PROXY', { TRUST_PROXY: '1' }],
    ['TRUST_PROXY', { TRUST_PROXY: 'yes' }],
    ['TRUST_PROXY', { TRUST_PROXY: '10.0.0.0/33' }],
    ['TRUST_PROXY', { TRUST_PROXY: '0.0.0.0/0' }],
    ['TRUST_PROXY', { TRUST_PROXY: '::/0' }],
    ['TRUST_PROXY', { TRUST_PROXY: 'loopback,proxy.internal' }],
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
      /NODE_ENV: .*\nPORT: .*\nDATABASE_URL: .*\nSMTP_URL: .*\nMAIL_FROM: /,
    );
  });
});
