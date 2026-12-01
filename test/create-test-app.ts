import type { INestApplicationContext, ModuleMetadata } from '@nestjs/common';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import { NestNodeApplication, NodeAdapter } from '@nestjs/platform-node';
import { configureApp } from '../src/configure-app.js';

/**
 * Builds an initialized app the way `main.ts` does: same adapter, same
 * `configureApp`. Mail goes to memory instead of SMTP: read it with
 * `mailbox(app)`. Close the app with `app.close()` when the suite ends.
 */
export async function createTestApp(
  metadata: ModuleMetadata,
): Promise<NestNodeApplication> {
  const moduleFixture = await Test.createTestingModule(metadata)
    .overrideProvider(MailTransport)
    .useValue(new InMemoryMailTransport())
    .compile();
  const app = moduleFixture.createNestApplication<NestNodeApplication>(
    new NodeAdapter(),
  );
  configureApp(app);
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
