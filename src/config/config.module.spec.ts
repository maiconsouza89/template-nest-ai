import type { ConfigType } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { appConfig as AppConfig } from './app.config.js';
import type { databaseConfig as DatabaseConfig } from './database.config.js';
import type { mailConfig as MailConfig } from './mail.config.js';

// The module validates the environment when its file is evaluated, so each
// test stubs the environment first and imports a fresh copy.
async function compile() {
  vi.resetModules();
  const { AppConfigModule } = await import('./config.module.js');
  const { appConfig } = await import('./app.config.js');
  const { databaseConfig } = await import('./database.config.js');
  const { mailConfig } = await import('./mail.config.js');
  const moduleRef = await Test.createTestingModule({
    imports: [AppConfigModule],
  }).compile();
  return {
    app: moduleRef.get<ConfigType<typeof AppConfig>>(appConfig.KEY),
    database: moduleRef.get<ConfigType<typeof DatabaseConfig>>(
      databaseConfig.KEY,
    ),
    mail: moduleRef.get<ConfigType<typeof MailConfig>>(mailConfig.KEY),
  };
}

describe('AppConfigModule', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('exposes the validated environment as typed namespaces', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('PORT', '8080');
    vi.stubEnv('DATABASE_URL', 'postgres://api:secret@db.internal:5432/api');
    vi.stubEnv('SMTP_URL', 'smtps://api:secret@smtp.internal:465');
    vi.stubEnv('MAIL_FROM', 'API <api@example.com>');

    await expect(compile()).resolves.toEqual({
      app: { nodeEnv: 'production', port: 8080, shutdownDelayMs: 5_000 },
      database: { url: 'postgres://api:secret@db.internal:5432/api' },
      mail: {
        smtpUrl: 'smtps://api:secret@smtp.internal:465',
        from: 'API <api@example.com>',
      },
    });
  });

  it('stops the boot naming the invalid variable', async () => {
    vi.stubEnv('PORT', 'not-a-port');

    await expect(compile()).rejects.toThrow(/Config validation error:\nPORT: /);
  });
});
