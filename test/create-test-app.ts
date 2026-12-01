import type { INestApplicationContext, ModuleMetadata } from '@nestjs/common';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { type HttpConfig, httpConfig } from '../src/config/http.config.js';
import { configureApp, createHttpAdapter } from '../src/configure-app.js';

/**
 * Builds an initialized app the way `main.ts` does: same adapter, same
 * `configureApp`. Mail goes to memory instead of SMTP: read it with
 * `mailbox(app)`. `http` replaces values of the `http` namespace (CORS
 * origins, trusted proxies) for one suite. Close the app with `app.close()`
 * when the suite ends.
 */
export async function createTestApp(
  metadata: ModuleMetadata,
  http: Partial<HttpConfig> = {},
): Promise<NestNodeApplication> {
  const config = { ...httpConfig(), ...http };
  const moduleFixture = await Test.createTestingModule(metadata)
    .overrideProvider(MailTransport)
    .useValue(new InMemoryMailTransport())
    // So a provider that injects the namespace sees what the pipeline sees.
    .overrideProvider(httpConfig.KEY)
    .useValue(config)
    .compile();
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
