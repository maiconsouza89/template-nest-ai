import type { INestApplicationContext, ModuleMetadata } from '@nestjs/common';
import {
  PasswordHasher,
  type TokenPair,
  TokenService,
} from '@nestjs/authentication';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { ThrottlerGuard } from '@nestjs/throttler';
import { type HttpConfig, httpConfig } from '../src/config/http.config.js';
import { configureApp, createHttpAdapter } from '../src/configure-app.js';
import { databaseConfig } from '../src/config/database.config.js';
import { UsersService } from '../src/users/users.service.js';
import { testDatabaseUrl } from './database/postgres-database.js';

export interface TestAppOptions {
  http?: Partial<HttpConfig>;
  rateLimit?: boolean;
}

/** The `Content-Type` of every error response. */
export const PROBLEM_JSON = /^application\/problem\+json/;

/**
 * Builds an initialized app the way `main.ts` does, on the database of the
 * test file. Mail goes to memory (`mailbox(app)`), and the rate limit is off
 * unless `rateLimit` is set. `http` replaces values of the `http` namespace.
 */
export async function createTestApp(
  metadata: ModuleMetadata,
  { http = {}, rateLimit = false }: TestAppOptions = {},
): Promise<NestNodeApplication> {
  const config = { ...httpConfig(), ...http };
  const builder = Test.createTestingModule(metadata)
    // A factory, so only an app that imports the database creates one.
    .overrideProvider(databaseConfig.KEY)
    .useFactory({ factory: async () => ({ url: await testDatabaseUrl() }) })
    .overrideProvider(MailTransport)
    .useValue(new InMemoryMailTransport())
    // The real cost is ~0.3 s and 128 MiB per hash.
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    // So a provider that injects the namespace sees what the pipeline sees.
    .overrideProvider(httpConfig.KEY)
    .useValue(config);
  // A suite makes more requests from one address than a client may.
  if (!rateLimit) {
    builder
      .overrideProvider(ThrottlerGuard)
      .useValue({ canActivate: () => true });
  }
  const moduleFixture = await builder.compile();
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

// An account and its tokens, without the cost of the sign-up and login routes.
export async function signIn(
  app: INestApplicationContext,
  email: string,
  { verified = true } = {},
): Promise<TokenPair> {
  const users = app.get(UsersService, { strict: false });
  const user = await users.create({ email, passwordHash: 'hash' });
  if (verified) await users.markEmailVerified(user.id, email);
  return app.get(TokenService, { strict: false }).issue(user.id);
}
