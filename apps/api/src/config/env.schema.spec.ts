import { envSchema } from './env.schema.js';

// The variables with no default.
const required = {
  DATABASE_URL: 'postgres://app:app@localhost:5432/app',
  SMTP_URL: 'smtp://localhost:1025',
  MAIL_FROM: 'App <no-reply@example.com>',
  EMAIL_VERIFICATION_URL: 'https://app.example.com/verify-email',
  PASSWORD_RESET_URL: 'https://app.example.com/reset-password',
  ORGANIZATION_INVITATION_URL: 'https://app.example.com/accept-invitation',
  ORGANIZATION_URL: 'https://app.example.com/organizations',
  S3_ENDPOINT: 'http://localhost:9000',
  S3_REGION: 'us-east-1',
  S3_BUCKET: 'images',
  S3_PUBLIC_URL: 'http://localhost:9000/images',
  S3_FORCE_PATH_STYLE: 'true',
  S3_ACCESS_KEY_ID: 'key',
  S3_SECRET_ACCESS_KEY: 'secret',
};

describe('envSchema', () => {
  it('applies the defaults when only the required variables are set', () => {
    expect(envSchema.parse(required)).toEqual({
      ...required,
      S3_FORCE_PATH_STYLE: true,
      NODE_ENV: 'development',
      PORT: 4000,
      CORS_ORIGINS: [],
      TRUST_PROXY: false,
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
    ['PASSWORD_RESET_URL', { PASSWORD_RESET_URL: undefined }],
    ['PASSWORD_RESET_URL', { PASSWORD_RESET_URL: 'app.example.com' }],
    ['EMAIL_VERIFICATION_URL', { EMAIL_VERIFICATION_URL: undefined }],
    ['EMAIL_VERIFICATION_URL', { EMAIL_VERIFICATION_URL: 'app.example.com' }],
    ['EMAIL_VERIFICATION_URL', { EMAIL_VERIFICATION_URL: 'ftp://example.com' }],
    ['ORGANIZATION_INVITATION_URL', { ORGANIZATION_INVITATION_URL: undefined }],
    ['ORGANIZATION_URL', { ORGANIZATION_URL: undefined }],
    ['OPENAPI_ENABLED', { OPENAPI_ENABLED: 'maybe' }],
    ['S3_ENDPOINT', { S3_ENDPOINT: undefined }],
    ['S3_ENDPOINT', { S3_ENDPOINT: 'localhost:9000' }],
    ['S3_REGION', { S3_REGION: undefined }],
    ['S3_BUCKET', { S3_BUCKET: undefined }],
    ['S3_PUBLIC_URL', { S3_PUBLIC_URL: undefined }],
    ['S3_PUBLIC_URL', { S3_PUBLIC_URL: 'ftp://cdn.example.com' }],
    ['S3_FORCE_PATH_STYLE', { S3_FORCE_PATH_STYLE: undefined }],
    ['S3_FORCE_PATH_STYLE', { S3_FORCE_PATH_STYLE: 'maybe' }],
    ['S3_ACCESS_KEY_ID', { S3_ACCESS_KEY_ID: undefined }],
    ['S3_SECRET_ACCESS_KEY', { S3_SECRET_ACCESS_KEY: undefined }],
  ])('rejects an invalid %s', (variable, overrides) => {
    const result = envSchema.safeParse({ ...required, ...overrides });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([variable]);
  });
});

describe('loadEnv', () => {
  // The result is kept for the process, so each test loads a fresh copy.
  const load = async () => {
    vi.resetModules();
    return (await import('./env.schema.js')).loadEnv;
  };

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('treats an empty variable as not set', async () => {
    vi.stubEnv('PORT', '');
    vi.stubEnv('NODE_ENV', '');

    expect((await load())()).toMatchObject({
      PORT: 4000,
      NODE_ENV: 'development',
    });
  });

  it('names every invalid variable', async () => {
    vi.stubEnv('PORT', 'abc');
    vi.stubEnv('DATABASE_URL', '');

    expect(await load()).toThrow(
      /Config validation error:\nPORT: .*\nDATABASE_URL: /,
    );
  });

  it('parses the environment once per process', async () => {
    const loadEnv = await load();
    const env = loadEnv();
    vi.stubEnv('PORT', '8080');

    expect(loadEnv()).toBe(env);
  });
});
