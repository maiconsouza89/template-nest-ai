import type { INestApplicationContext, ModuleMetadata } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { ThrottlerGuard } from '@nestjs/throttler';
import { type HttpConfig, httpConfig } from '../src/config/http.config.js';
import { configureApp, createHttpAdapter } from '../src/configure-app.js';
import { DATABASE_OPTIONS } from '../src/database/database.module.js';
import { createTestDatabase } from './database/test-database.js';

/** The `Content-Type` of every error response. */
export const PROBLEM_JSON = /^application\/problem\+json/;

/**
 * Builds an initialized app the way `main.ts` does: same adapter, same
 * `configureApp`. The database is the test file's own (`createTestDatabase`),
 * shared by the apps the file creates. Mail goes to memory instead of SMTP:
 * read it with `mailbox(app)`. The rate limit is off, unless `customize` is
 * `withRateLimit`. `http` replaces values of the `http` namespace (CORS
 * origins, trusted proxies) for one suite, and `customize` overrides more
 * providers before the module compiles. Close the app with `app.close()` when
 * the suite ends.
 */
export async function createTestApp(
  metadata: ModuleMetadata,
  http: Partial<HttpConfig> = {},
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (
    builder,
  ) => builder,
): Promise<NestNodeApplication> {
  const config = { ...httpConfig(), ...http };
  const builder = Test.createTestingModule(metadata)
    // Only runs for an app that imports the database. The pool belongs to
    // the test file, which may create another app: the app must not end it.
    .overrideProvider(DATABASE_OPTIONS)
    .useFactory({
      factory: async () => ({
        db: await createTestDatabase(),
        autoCloseConnection: false,
      }),
    })
    .overrideProvider(MailTransport)
    .useValue(new InMemoryMailTransport())
    // The real cost is ~0.3 s and 128 MiB per hash.
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    // No rate limit: a suite makes more requests from one address than a
    // client may. A suite that tests the limit puts the guard back.
    .overrideProvider(ThrottlerGuard)
    .useValue({ canActivate: () => true })
    // So a provider that injects the namespace sees what the pipeline sees.
    .overrideProvider(httpConfig.KEY)
    .useValue(config);
  const moduleFixture = await customize(builder).compile();
  const app = moduleFixture.createNestApplication<NestNodeApplication>(
    createHttpAdapter(config),
  );
  configureApp(app, config);
  await app.init();
  return app;
}

/**
 * The emails the app sent, oldest first in `mails`. `assertSent({ to })`
 * returns the latest match and `link()` on it finds a link in the body. The
 * mailbox lives as long as the app: call `mailbox(app).clear()` in
 * `beforeEach` when a suite shares one app, or a test can match the mail of
 * an earlier one.
 */
export function mailbox(app: INestApplicationContext): InMemoryMailTransport {
  return app.get<InMemoryMailTransport>(MailTransport, { strict: false });
}

/** A `customize` of `createTestApp` that keeps the rate limit on. */
export function withRateLimit(builder: TestingModuleBuilder) {
  return builder.overrideProvider(ThrottlerGuard).useClass(ThrottlerGuard);
}
